import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  Res,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';
import { CurrentUser } from '../auth/decorators';
import { SupportService } from './support.service';
import { CreateThreadDto, SendMessageDto } from './dto';
import { buildWrapUpInstruction } from './prompts/system-prompt';

@ApiTags('Support')
@ApiBearerAuth('JWT')
@Controller('support')
export class SupportController {
  private readonly logger = new Logger(SupportController.name);

  constructor(private readonly supportService: SupportService) {}

  @Get('settings')
  @ApiOperation({ summary: 'Récupérer les paramètres support' })
  getSupportSettings() {
    return this.supportService.getSupportSettings();
  }

  @Post('threads')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Créer une conversation de support' })
  async createThread(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateThreadDto,
  ) {
    const thread = await this.supportService.createThread(userId, dto);
    return { threadId: thread.id, isVoice: !!dto.audioUrl };
  }

  @Get('threads')
  @ApiOperation({ summary: 'Lister mes conversations de support' })
  getMyThreads(@CurrentUser('id') userId: string) {
    return this.supportService.getThreadsByUser(userId);
  }

  @Get('threads/:id')
  @ApiOperation({ summary: "Détail d'une conversation de support" })
  getThread(
    @CurrentUser('id') userId: string,
    @Param('id') threadId: string,
  ) {
    return this.supportService.getThread(userId, threadId);
  }

  @Post('threads/:id/messages')
  @ApiOperation({ summary: 'Envoyer un message et recevoir la réponse IA (SSE)' })
  async sendMessage(
    @CurrentUser('id') userId: string,
    @Param('id') threadId: string,
    @Body() dto: SendMessageDto,
    @Res() res: Response,
  ) {
    this.setSseHeaders(res);

    try {
      // 1. Check if AI is enabled
      const aiEnabled = await this.supportService.isAiEnabled();
      if (!aiEnabled) {
        res.write(
          `data: ${JSON.stringify({ type: 'error', message: "Le chatbot IA est temporairement désactivé. Veuillez contacter le support par téléphone." })}\n\n`,
        );
        return;
      }

      // 2. Store user message
      const userMessage = await this.supportService.addUserMessage(
        threadId,
        userId,
        dto.content,
        dto.audioUrl,
        dto.duration,
      );

      // 2a. Voice message handling
      if (dto.audioUrl) {
        const voiceAiEnabled = await this.supportService.isVoiceAiEnabled();

        if (voiceAiEnabled) {
          // Transcribe audio → treat as text message for AI
          const transcription = await this.supportService.transcribeAudio(dto.audioUrl);
          if (transcription) {
            await this.supportService.updateMessageTranscription(userMessage.id, transcription);
            res.write(
              `data: ${JSON.stringify({ type: 'transcription', text: transcription })}\n\n`,
            );
            // Continue with normal AI flow below (don't return)
          } else {
            // Transcription failed — fallback
            const systemMsg = await this.supportService.addSystemMessage(
              threadId,
              'Message vocal reçu. La transcription a échoué, un conseiller écoutera votre message.',
            );
            res.write(
              `data: ${JSON.stringify({ type: 'chunk', text: systemMsg.content })}\n\n`,
            );
            res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
            return;
          }
        } else {
          // Voice AI disabled — encouragement message
          const systemMsg = await this.supportService.addSystemMessage(
            threadId,
            'Message vocal reçu. Pour que je puisse mieux vous aider, merci de privilégier les messages écrits afin de bien recueillir toutes les informations nécessaires.',
          );
          res.write(
            `data: ${JSON.stringify({ type: 'chunk', text: systemMsg.content })}\n\n`,
          );
          res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
          return;
        }
      }

      // 2b. Check if admin has intervened — skip AI response
      const adminIntervened =
        await this.supportService.hasAdminIntervened(threadId);
      if (adminIntervened) {
        res.write(
          `data: ${JSON.stringify({ type: 'admin_active' })}\n\n`,
        );
        res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
        return;
      }

      // 3. Check AI message count vs limit
      const aiCount = await this.supportService.getAiMessageCount(threadId);
      const maxMessages = await this.supportService.getMaxAiMessages();

      if (aiCount >= maxMessages) {
        res.write(
          `data: ${JSON.stringify({ type: 'thread_closed', message: 'Le nombre maximum de messages IA a été atteint.' })}\n\n`,
        );
        return;
      }

      // 4. Build context with wrap-up instruction if near limit
      const { systemPrompt, messages } =
        await this.supportService.buildContext(userId, threadId);
      const messagesRemaining = maxMessages - aiCount - 1;
      const finalSystemPrompt =
        systemPrompt + buildWrapUpInstruction(messagesRemaining);

      // 5. Stream AI response
      const { fullResponse, escalationRequested } = await this.streamAiResponse(
        res,
        finalSystemPrompt,
        messages,
        threadId,
      );

      // 5b. Auto-escalation detected
      if (escalationRequested) {
        res.write(
          `data: ${JSON.stringify({ type: 'escalation_needed' })}\n\n`,
        );
      }

      // 6. Check if we've reached the limit after storing
      const newAiCount = aiCount + 1;
      if (newAiCount >= maxMessages && fullResponse) {
        const report =
          await this.supportService.autoCloseThread(threadId);
        res.write(
          `data: ${JSON.stringify({ type: 'auto_closed', report })}\n\n`,
        );
      }

      // 7. Signal completion
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    } catch (error) {
      this.logger.error(
        `Error streaming AI response for thread ${threadId}`,
        error,
      );
      res.write(
        `data: ${JSON.stringify({ type: 'error', message: 'Une erreur est survenue' })}\n\n`,
      );
    } finally {
      res.end();
    }
  }

  @Post('threads/:id/initial-response')
  @ApiOperation({ summary: 'Obtenir la première réponse IA (sans re-stocker le message user)' })
  async getInitialAiResponse(
    @CurrentUser('id') userId: string,
    @Param('id') threadId: string,
    @Res() res: Response,
  ) {
    this.setSseHeaders(res);

    try {
      // 1. Check if AI is enabled
      const aiEnabled = await this.supportService.isAiEnabled();
      if (!aiEnabled) {
        res.write(
          `data: ${JSON.stringify({ type: 'error', message: "Le chatbot IA est temporairement désactivé. Veuillez contacter le support par téléphone." })}\n\n`,
        );
        return;
      }

      // 1b. Check if the initial message is a voice message
      const initialMessage = await this.supportService.getInitialMessage(threadId);
      if (initialMessage?.audioUrl) {
        const voiceAiEnabled = await this.supportService.isVoiceAiEnabled();
        if (voiceAiEnabled) {
          // Transcribe audio
          const transcription = await this.supportService.transcribeAudio(initialMessage.audioUrl);
          if (transcription) {
            await this.supportService.updateMessageTranscription(initialMessage.id, transcription);
            res.write(
              `data: ${JSON.stringify({ type: 'transcription', text: transcription })}\n\n`,
            );
            // Continue with normal AI flow below
          } else {
            // Transcription failed — fallback
            const systemMsg = await this.supportService.addSystemMessage(
              threadId,
              'Message vocal reçu. La transcription a échoué, un conseiller écoutera votre message.',
            );
            res.write(
              `data: ${JSON.stringify({ type: 'chunk', text: systemMsg.content })}\n\n`,
            );
            res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
            return;
          }
        } else {
          // Voice AI disabled — encouragement message
          const systemMsg = await this.supportService.addSystemMessage(
            threadId,
            'Message vocal reçu. Pour que je puisse mieux vous aider, merci de privilégier les messages écrits afin de bien recueillir toutes les informations nécessaires.',
          );
          res.write(
            `data: ${JSON.stringify({ type: 'chunk', text: systemMsg.content })}\n\n`,
          );
          res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
          return;
        }
      }

      // 2. Check if admin has intervened — skip AI response
      const adminIntervened =
        await this.supportService.hasAdminIntervened(threadId);
      if (adminIntervened) {
        res.write(
          `data: ${JSON.stringify({ type: 'admin_active' })}\n\n`,
        );
        res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
        return;
      }

      // 3. Build context (message already exists in DB from createThread)
      const { systemPrompt, messages } =
        await this.supportService.buildContext(userId, threadId);

      // 4. Check AI count + wrap-up
      const aiCount = await this.supportService.getAiMessageCount(threadId);
      const maxMessages = await this.supportService.getMaxAiMessages();
      const messagesRemaining = maxMessages - aiCount - 1;
      const finalSystemPrompt =
        systemPrompt + buildWrapUpInstruction(messagesRemaining);

      // 5. Stream AI response
      const { fullResponse, escalationRequested } = await this.streamAiResponse(
        res,
        finalSystemPrompt,
        messages,
        threadId,
      );

      // 5b. Auto-escalation detected
      if (escalationRequested) {
        res.write(
          `data: ${JSON.stringify({ type: 'escalation_needed' })}\n\n`,
        );
      }

      // 6. Check auto-close
      const newAiCount = aiCount + 1;
      if (newAiCount >= maxMessages && fullResponse) {
        const report =
          await this.supportService.autoCloseThread(threadId);
        res.write(
          `data: ${JSON.stringify({ type: 'auto_closed', report })}\n\n`,
        );
      }

      // 7. Signal completion
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    } catch (error) {
      this.logger.error(
        `Error streaming initial AI response for thread ${threadId}`,
        error,
      );
      res.write(
        `data: ${JSON.stringify({ type: 'error', message: 'Une erreur est survenue' })}\n\n`,
      );
    } finally {
      res.end();
    }
  }

  @Patch('threads/:id/resolve')
  @ApiOperation({ summary: 'Résoudre une conversation et générer un rapport' })
  resolveThread(
    @CurrentUser('id') userId: string,
    @Param('id') threadId: string,
  ) {
    return this.supportService.resolveThread(userId, threadId);
  }

  @Patch('threads/:id/escalate')
  @ApiOperation({ summary: 'Escalader une conversation vers le support humain' })
  escalateThread(
    @CurrentUser('id') userId: string,
    @Param('id') threadId: string,
  ) {
    return this.supportService.escalateThread(userId, threadId);
  }

  @Patch('threads/:id/dismiss')
  @ApiOperation({ summary: 'Fermer une conversation (sans rapport IA)' })
  dismissThread(
    @CurrentUser('id') userId: string,
    @Param('id') threadId: string,
  ) {
    return this.supportService.dismissThread(userId, threadId);
  }

  // ─── Private helpers ───────────────────────────────

  private setSseHeaders(res: Response): void {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
  }

  /**
   * Streams the AI response via SSE and stores the full message in DB.
   * Detects [ESCALADE] tag for auto-escalation.
   */
  private async streamAiResponse(
    res: Response,
    systemPrompt: string,
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
    threadId: string,
  ): Promise<{ fullResponse: string; escalationRequested: boolean }> {
    const chunks: string[] = [];
    const aiService = this.supportService.getAiService();

    for await (const chunk of aiService.streamResponse(
      systemPrompt,
      messages,
    )) {
      chunks.push(chunk);
      res.write(
        `data: ${JSON.stringify({ type: 'chunk', text: chunk })}\n\n`,
      );
    }

    const rawResponse = chunks.join('');
    const escalationRequested = rawResponse.includes('[ESCALADE]');
    const fullResponse = rawResponse.replace(/\s*\[ESCALADE\]\s*/g, '').trim();

    if (fullResponse) {
      await this.supportService.addAiMessage(threadId, fullResponse);
    }

    if (escalationRequested) {
      await this.supportService.autoEscalateThread(threadId);
    }

    return { fullResponse, escalationRequested };
  }
}

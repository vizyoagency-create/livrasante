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

@ApiTags('Support')
@ApiBearerAuth('JWT')
@Controller('support')
export class SupportController {
  private readonly logger = new Logger(SupportController.name);

  constructor(private readonly supportService: SupportService) {}

  @Get('settings')
  @ApiOperation({ summary: 'Récupérer les paramètres support (numéro téléphone)' })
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

    // Return thread with initial AI response
    return { threadId: thread.id };
  }

  @Get('threads')
  @ApiOperation({ summary: 'Lister mes conversations de support' })
  getMyThreads(@CurrentUser('id') userId: string) {
    return this.supportService.getThreadsByUser(userId);
  }

  @Get('threads/:id')
  @ApiOperation({ summary: 'Détail d\'une conversation de support' })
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
    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    try {
      // 1. Store user message
      await this.supportService.addUserMessage(threadId, userId, dto.content);

      // 2. Build context for AI
      const { systemPrompt, messages } =
        await this.supportService.buildContext(userId, threadId);

      // 3. Stream AI response
      const chunks: string[] = [];
      const aiService = this.supportService.getAiService();

      for await (const chunk of aiService.streamResponse(
        systemPrompt,
        messages,
      )) {
        chunks.push(chunk);
        res.write(`data: ${JSON.stringify({ type: 'chunk', text: chunk })}\n\n`);
      }

      // 4. Store full AI response in DB
      const fullResponse = chunks.join('');
      await this.supportService.addAiMessage(threadId, fullResponse);

      // 5. Signal completion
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
}

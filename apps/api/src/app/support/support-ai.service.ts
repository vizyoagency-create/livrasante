import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { SupportContext, buildReportPrompt, buildSuggestionPrompt } from './prompts/system-prompt';

export interface IncidentReport {
  summary: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  problemDescription: string;
  resolution: string;
  requiresHumanAction: boolean;
  recommendedActions: string[];
}

@Injectable()
export class SupportAiService {
  private readonly logger = new Logger(SupportAiService.name);
  private client: Anthropic | null = null;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('ANTHROPIC_API_KEY');
    if (apiKey) {
      this.client = new Anthropic({ apiKey });
      this.logger.log('Anthropic SDK initialized');
    } else {
      this.logger.warn('ANTHROPIC_API_KEY not set — AI support disabled');
    }
  }

  isEnabled(): boolean {
    return this.client !== null;
  }

  async *streamResponse(
    systemPrompt: string,
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  ): AsyncGenerator<string> {
    if (!this.client) {
      yield 'Le service d\'assistance IA est temporairement indisponible. Veuillez réessayer plus tard ou appeler le service client.';
      return;
    }

    const stream = this.client.messages.stream({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 512,
      system: systemPrompt,
      messages,
    });

    for await (const event of stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        yield event.delta.text;
      }
    }
  }

  async generateIncidentReport(
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
    context: SupportContext,
  ): Promise<IncidentReport | null> {
    if (!this.client) {
      return null;
    }

    try {
      const response = await this.client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: buildReportPrompt(context),
        messages: [
          ...messages,
          {
            role: 'user' as const,
            content: 'Génère le rapport d\'incident en JSON.',
          },
        ],
      });

      const text =
        response.content[0].type === 'text' ? response.content[0].text : '';

      // Extract JSON from response (handle potential markdown code blocks)
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        this.logger.warn('Failed to extract JSON from AI report response');
        return null;
      }

      return JSON.parse(jsonMatch[0]) as IncidentReport;
    } catch (error) {
      this.logger.error('Failed to generate incident report', error);
      return null;
    }
  }

  /**
   * Transcribes an audio file from a URL using Claude's multimodal capabilities.
   * Downloads the audio from S3/MinIO, sends it as base64 to Claude.
   */
  async transcribeAudio(audioUrl: string): Promise<string | null> {
    if (!this.client) {
      this.logger.warn('Transcription requested but Anthropic client not available');
      return null;
    }

    try {
      // 1. Download audio from S3/MinIO signed URL
      const response = await fetch(audioUrl);
      if (!response.ok) {
        this.logger.error(`Failed to download audio: HTTP ${response.status}`);
        return null;
      }

      const arrayBuffer = await response.arrayBuffer();
      const base64Data = Buffer.from(arrayBuffer).toString('base64');

      // Detect media type from Content-Type header or default to webm
      const contentType = response.headers.get('content-type') || 'audio/webm';

      // 2. Send to Claude for transcription
      const result = await this.client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'document',
                source: {
                  type: 'base64',
                  media_type: contentType,
                  data: base64Data,
                },
              } as Anthropic.DocumentBlockParam,
              {
                type: 'text',
                text: 'Transcris fidèlement ce message vocal en français. Retourne uniquement la transcription textuelle, sans commentaire ni formatage.',
              },
            ],
          },
        ],
      });

      const text =
        result.content[0].type === 'text' ? result.content[0].text?.trim() : '';

      if (!text) {
        this.logger.warn('Claude returned empty transcription');
        return null;
      }

      this.logger.log(`Audio transcribed successfully (${text.length} chars)`);
      return text;
    } catch (error) {
      this.logger.error('Failed to transcribe audio', error);
      return null;
    }
  }

  async generateSuggestions(
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
    context: SupportContext,
  ): Promise<string[]> {
    if (!this.client) {
      return [];
    }

    try {
      const response = await this.client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 512,
        system: buildSuggestionPrompt(context),
        messages: [
          ...messages,
          {
            role: 'user' as const,
            content: 'Propose 3 réponses suggérées en JSON array.',
          },
        ],
      });

      const text =
        response.content[0].type === 'text' ? response.content[0].text : '';

      // Extract JSON array from response
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        this.logger.warn('Failed to extract JSON from AI suggestions response');
        return [];
      }

      const suggestions = JSON.parse(jsonMatch[0]) as string[];
      return suggestions.slice(0, 3);
    } catch (error) {
      this.logger.error('Failed to generate suggestions', error);
      return [];
    }
  }
}

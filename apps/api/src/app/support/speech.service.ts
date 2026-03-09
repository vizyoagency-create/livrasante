import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { Readable } from 'stream';

@Injectable()
export class SpeechService {
  private readonly logger = new Logger(SpeechService.name);
  private client: OpenAI | null = null;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.client = new OpenAI({ apiKey });
      this.logger.log('OpenAI SDK initialized (Whisper speech-to-text)');
    } else {
      this.logger.warn(
        'OPENAI_API_KEY not set — voice transcription disabled',
      );
    }
  }

  isEnabled(): boolean {
    return this.client !== null;
  }

  /**
   * Transcribes an audio file from a URL using OpenAI Whisper API.
   * Downloads the audio from the URL (S3/MinIO signed URL), sends it to Whisper.
   */
  async transcribe(audioUrl: string): Promise<string | null> {
    if (!this.client) {
      this.logger.warn('Transcription requested but OpenAI client not available');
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
      const buffer = Buffer.from(arrayBuffer);

      // 2. Create a File-like object for the OpenAI API
      const file = new File([buffer], 'voice-message.webm', {
        type: 'audio/webm',
      });

      // 3. Call Whisper API
      const transcription = await this.client.audio.transcriptions.create({
        model: 'whisper-1',
        file,
        language: 'fr',
        response_format: 'text',
      });

      const text =
        typeof transcription === 'string'
          ? transcription.trim()
          : (transcription as { text: string }).text?.trim();

      if (!text) {
        this.logger.warn('Whisper returned empty transcription');
        return null;
      }

      this.logger.log(
        `Audio transcribed successfully (${text.length} chars)`,
      );
      return text;
    } catch (error) {
      this.logger.error('Failed to transcribe audio', error);
      return null;
    }
  }
}

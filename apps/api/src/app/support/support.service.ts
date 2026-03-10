import {
  Injectable,
  Inject,
  Logger,
  NotFoundException,
  ForbiddenException,
  forwardRef,
} from '@nestjs/common';
import { Prisma, SupportCategory, SupportThreadStatus } from '@prisma/client';
import { PrismaService } from '../prisma';
import { SupportAiService, IncidentReport } from './support-ai.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ChatGateway } from '../chat/chat.gateway';
import { SupportContext, buildSystemPrompt } from './prompts/system-prompt';
import { CreateThreadDto } from './dto';

@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: SupportAiService,
    private readonly notifications: NotificationsService,
    @Inject(forwardRef(() => ChatGateway))
    private readonly chatGateway: ChatGateway,
  ) {}

  // ─── Client endpoints ──────────────────────────────

  async createThread(userId: string, dto: CreateThreadDto) {
    // 1. Create thread
    const thread = await this.prisma.supportThread.create({
      data: {
        userId,
        category: dto.category,
        orderId: dto.orderId,
      },
    });

    // 2. Store user's initial message (with audio metadata if voice)
    await this.prisma.supportMessage.create({
      data: {
        threadId: thread.id,
        role: 'user',
        content: dto.initialMessage,
        audioUrl: dto.audioUrl,
        duration: dto.duration,
        transcription: dto.transcription,
      },
    });

    // Note: voice message handling (transcription or system message) is done
    // in getInitialAiResponse(), not here, to avoid duplicate messages.

    this.logger.log(
      `Support thread ${thread.id} created by user ${userId} (${dto.category})`,
    );

    // Notify admin dashboard in real-time
    this.chatGateway.emitSupportNewThread({
      id: thread.id,
      category: dto.category,
      userId,
      createdAt: thread.createdAt,
    });

    return thread;
  }

  async getThreadsByUser(userId: string) {
    return this.prisma.supportThread.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { messages: true } },
      },
    });
  }

  async getThread(userId: string, threadId: string) {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        order: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            pharmacy: { select: { name: true } },
          },
        },
      },
    });

    if (!thread) throw new NotFoundException('Conversation introuvable');
    if (thread.userId !== userId)
      throw new ForbiddenException('Accès non autorisé');

    return thread;
  }

  async addUserMessage(
    threadId: string,
    userId: string,
    content: string,
    audioUrl?: string,
    duration?: number,
    transcription?: string,
  ) {
    // Verify access
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });
    if (!thread) throw new NotFoundException('Conversation introuvable');
    if (thread.userId !== userId)
      throw new ForbiddenException('Accès non autorisé');
    if (thread.status === 'RESOLVED')
      throw new ForbiddenException('Cette conversation est déjà résolue');

    const message = await this.prisma.supportMessage.create({
      data: { threadId, role: 'user', content, audioUrl, duration, transcription },
    });

    // Touch thread updatedAt
    await this.prisma.supportThread.update({
      where: { id: threadId },
      data: { updatedAt: new Date() },
    });

    // Notify admin dashboard in real-time
    this.chatGateway.emitSupportNewMessage(threadId, message);

    return message;
  }

  async addAiMessage(threadId: string, content: string) {
    const message = await this.prisma.supportMessage.create({
      data: { threadId, role: 'assistant', content },
    });

    // Notify all listeners (admin + client) in real-time
    this.chatGateway.emitSupportNewMessage(threadId, message);

    return message;
  }

  async addSystemMessage(threadId: string, content: string) {
    const message = await this.prisma.supportMessage.create({
      data: { threadId, role: 'system', content },
    });

    this.chatGateway.emitSupportNewMessage(threadId, message);

    return message;
  }

  async buildContext(
    userId: string,
    threadId: string,
  ): Promise<{ systemPrompt: string; messages: Array<{ role: 'user' | 'assistant'; content: string }>; context: SupportContext }> {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        user: { select: { displayName: true, email: true, phone: true } },
        order: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            pharmacy: { select: { name: true } },
          },
        },
      },
    });

    if (!thread) throw new NotFoundException('Conversation introuvable');

    // Count AI messages and get max for context
    const aiMessageCount = thread.messages.filter(
      (m) => m.role === 'assistant',
    ).length;
    const maxAiMessages = await this.getMaxAiMessages();

    const ctx: SupportContext = {
      userName: thread.user.displayName,
      userPhone: thread.user.phone ?? undefined,
      userEmail: thread.user.email ?? undefined,
      category: thread.category,
      orderId: thread.order?.id,
      orderStatus: thread.order?.status,
      orderPharmacy: thread.order?.pharmacy?.name,
      orderCreatedAt: thread.order?.createdAt?.toLocaleDateString('fr-FR'),
      aiMessageCount,
      maxAiMessages,
    };

    const systemPrompt = buildSystemPrompt(ctx);
    const messages = thread.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.transcription
          ? `[Transcription du message vocal] ${m.transcription}`
          : m.content,
      }));

    return { systemPrompt, messages, context: ctx };
  }

  getAiService(): SupportAiService {
    return this.aiService;
  }

  async resolveThread(userId: string, threadId: string) {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });

    if (!thread) throw new NotFoundException('Conversation introuvable');
    if (thread.userId !== userId)
      throw new ForbiddenException('Accès non autorisé');

    const updated = await this.prisma.supportThread.update({
      where: { id: threadId },
      data: {
        status: SupportThreadStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });

    this.chatGateway.emitSupportThreadUpdated(threadId, {
      status: 'RESOLVED',
      updatedAt: new Date(),
    });

    // Generate report (respects auto-report setting)
    const report = await this.generateAndSaveReport(threadId);

    this.logger.log(
      `Support thread ${threadId} resolved (severity: ${report?.severity ?? 'unknown'})`,
    );

    return updated;
  }

  async escalateThread(userId: string, threadId: string) {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });

    if (!thread) throw new NotFoundException('Conversation introuvable');
    if (thread.userId !== userId)
      throw new ForbiddenException('Accès non autorisé');

    const updated = await this.prisma.supportThread.update({
      where: { id: threadId },
      data: { status: SupportThreadStatus.ESCALATED },
    });

    await this.notifyAdmins(threadId, null);
    this.chatGateway.emitSupportThreadUpdated(threadId, {
      status: 'ESCALATED',
      updatedAt: new Date(),
    });

    this.logger.log(`Support thread ${threadId} escalated by user`);
    return updated;
  }

  async autoEscalateThread(threadId: string) {
    const updated = await this.prisma.supportThread.update({
      where: { id: threadId },
      data: { status: SupportThreadStatus.ESCALATED },
    });

    await this.notifyAdmins(threadId, null);
    this.chatGateway.emitSupportThreadUpdated(threadId, {
      status: 'ESCALATED',
      updatedAt: new Date(),
    });

    this.logger.log(`Support thread ${threadId} auto-escalated by AI`);
    return updated;
  }

  async dismissThread(userId: string, threadId: string) {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });

    if (!thread) throw new NotFoundException('Conversation introuvable');
    if (thread.userId !== userId)
      throw new ForbiddenException('Accès non autorisé');

    const updated = await this.prisma.supportThread.update({
      where: { id: threadId },
      data: {
        status: SupportThreadStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });

    this.chatGateway.emitSupportThreadUpdated(threadId, {
      status: 'RESOLVED',
      updatedAt: new Date(),
    });

    // Generate report (respects auto-report setting)
    await this.generateAndSaveReport(threadId);

    this.logger.log(`Support thread ${threadId} dismissed by user`);
    return updated;
  }

  // ─── Admin endpoints ───────────────────────────────

  async getAllThreads(query: {
    status?: SupportThreadStatus;
    category?: SupportCategory;
    severity?: string;
    page?: number;
    limit?: number;
  }) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (query.status) where['status'] = query.status;
    if (query.category) where['category'] = query.category;
    if (query.severity) where['severity'] = query.severity;

    const [data, total] = await Promise.all([
      this.prisma.supportThread.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          user: {
            select: { id: true, displayName: true, email: true, phone: true },
          },
          _count: { select: { messages: true } },
        },
      }),
      this.prisma.supportThread.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getThreadAdmin(threadId: string) {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        user: {
          select: {
            id: true,
            displayName: true,
            email: true,
            phone: true,
            role: true,
          },
        },
        order: {
          select: {
            id: true,
            status: true,
            totalAmount: true,
            createdAt: true,
            pharmacy: { select: { name: true } },
          },
        },
      },
    });

    if (!thread) throw new NotFoundException('Conversation introuvable');
    return thread;
  }

  async escalateThreadAdmin(threadId: string) {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });
    if (!thread) throw new NotFoundException('Conversation introuvable');

    const updated = await this.prisma.supportThread.update({
      where: { id: threadId },
      data: { status: SupportThreadStatus.ESCALATED },
    });
    this.chatGateway.emitSupportThreadUpdated(threadId, {
      status: 'ESCALATED',
      updatedAt: new Date(),
    });
    return updated;
  }

  async resolveThreadAdmin(threadId: string) {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });
    if (!thread) throw new NotFoundException('Conversation introuvable');

    const updated = await this.prisma.supportThread.update({
      where: { id: threadId },
      data: {
        status: SupportThreadStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });
    this.chatGateway.emitSupportThreadUpdated(threadId, {
      status: 'RESOLVED',
      updatedAt: new Date(),
    });

    // Generate report (respects auto-report setting)
    await this.generateAndSaveReport(threadId);

    return updated;
  }

  // ─── Support settings ──────────────────────────────

  async getSupportSettings() {
    const [phoneSetting, aiEnabledSetting, voiceAiSetting] = await Promise.all([
      this.prisma.setting.findUnique({ where: { key: 'supportPhoneNumber' } }),
      this.prisma.setting.findUnique({ where: { key: 'supportAiEnabled' } }),
      this.prisma.setting.findUnique({ where: { key: 'supportVoiceAiEnabled' } }),
    ]);

    return {
      supportPhoneNumber:
        (phoneSetting?.value as string) ?? '+33 1 23 45 67 89',
      aiEnabled: aiEnabledSetting
        ? (aiEnabledSetting.value as boolean)
        : true,
      voiceAiEnabled: voiceAiSetting
        ? (voiceAiSetting.value as boolean)
        : false,
    };
  }

  async isAiEnabled(): Promise<boolean> {
    const setting = await this.prisma.setting.findUnique({
      where: { key: 'supportAiEnabled' },
    });
    return setting ? (setting.value as boolean) : true;
  }

  async isVoiceAiEnabled(): Promise<boolean> {
    const setting = await this.prisma.setting.findUnique({
      where: { key: 'supportVoiceAiEnabled' },
    });
    return setting ? (setting.value as boolean) : false;
  }

  async getMaxAiMessages(): Promise<number> {
    const setting = await this.prisma.setting.findUnique({
      where: { key: 'supportMaxAiMessages' },
    });
    return setting ? (setting.value as number) : 10;
  }

  // ─── Voice transcription ──────────────────────────

  async updateMessageTranscription(
    messageId: string,
    transcription: string,
  ): Promise<void> {
    await this.prisma.supportMessage.update({
      where: { id: messageId },
      data: { transcription },
    });
  }

  async getInitialMessage(threadId: string) {
    return this.prisma.supportMessage.findFirst({
      where: { threadId, role: 'user' },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getAiMessageCount(threadId: string): Promise<number> {
    return this.prisma.supportMessage.count({
      where: { threadId, role: 'assistant' },
    });
  }

  async autoCloseThread(threadId: string): Promise<IncidentReport | null> {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });

    if (!thread) return null;

    await this.prisma.supportThread.update({
      where: { id: threadId },
      data: {
        status: SupportThreadStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });

    this.chatGateway.emitSupportThreadUpdated(threadId, {
      status: 'RESOLVED',
      updatedAt: new Date(),
    });

    // Generate report (respects auto-report setting)
    const report = await this.generateAndSaveReport(threadId);

    this.logger.log(
      `Support thread ${threadId} auto-closed (severity: ${report?.severity ?? 'unknown'})`,
    );

    return report;
  }

  // ─── Admin chat ──────────────────────────────────────

  async addAdminMessage(threadId: string, adminId: string, content: string) {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });
    if (!thread) throw new NotFoundException('Conversation introuvable');
    if (thread.status === 'RESOLVED')
      throw new ForbiddenException('Cette conversation est déjà résolue');

    const message = await this.prisma.supportMessage.create({
      data: { threadId, role: 'admin', content },
    });

    // Auto-escalate if thread is still OPEN (admin taking over)
    if (thread.status === 'OPEN') {
      await this.prisma.supportThread.update({
        where: { id: threadId },
        data: { status: SupportThreadStatus.ESCALATED, updatedAt: new Date() },
      });
    } else {
      await this.prisma.supportThread.update({
        where: { id: threadId },
        data: { updatedAt: new Date() },
      });
    }

    // Notify client mobile in real-time
    this.chatGateway.emitSupportNewMessage(threadId, message);
    if (thread.status === 'OPEN') {
      this.chatGateway.emitSupportThreadUpdated(threadId, {
        status: 'ESCALATED',
        updatedAt: new Date(),
      });
    }

    this.logger.log(`Admin ${adminId} sent message to thread ${threadId}`);
    return message;
  }

  async toggleClientChat(threadId: string, enabled: boolean) {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });
    if (!thread) throw new NotFoundException('Conversation introuvable');

    await this.prisma.supportThread.update({
      where: { id: threadId },
      data: { clientChatEnabled: enabled },
    });

    this.chatGateway.emitSupportThreadUpdated(threadId, {
      clientChatEnabled: enabled,
    });

    this.logger.log(
      `Client chat ${enabled ? 'enabled' : 'disabled'} for thread ${threadId}`,
    );
    return { clientChatEnabled: enabled };
  }

  async isAiSuggestionsEnabled(): Promise<boolean> {
    const setting = await this.prisma.setting.findUnique({
      where: { key: 'supportAiSuggestionsEnabled' },
    });
    return setting ? (setting.value as boolean) : false;
  }

  async generateSuggestions(threadId: string): Promise<string[]> {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        user: { select: { displayName: true, email: true, phone: true } },
        order: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            pharmacy: { select: { name: true } },
          },
        },
      },
    });

    if (!thread) throw new NotFoundException('Conversation introuvable');

    const ctx: SupportContext = {
      userName: thread.user.displayName,
      userPhone: thread.user.phone ?? undefined,
      userEmail: thread.user.email ?? undefined,
      category: thread.category,
      orderId: thread.order?.id,
      orderStatus: thread.order?.status,
      orderPharmacy: thread.order?.pharmacy?.name,
      orderCreatedAt: thread.order?.createdAt?.toLocaleDateString('fr-FR'),
    };

    const messages = thread.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.transcription
          ? `[Transcription du message vocal] ${m.transcription}`
          : m.content,
      }));

    return this.aiService.generateSuggestions(messages, ctx);
  }

  async hasAdminIntervened(threadId: string): Promise<boolean> {
    const count = await this.prisma.supportMessage.count({
      where: { threadId, role: 'admin' },
    });
    return count > 0;
  }

  // ─── Report generation ─────────────────────────────

  async isAutoReportEnabled(): Promise<boolean> {
    const setting = await this.prisma.setting.findUnique({
      where: { key: 'supportAutoReportEnabled' },
    });
    return setting ? (setting.value as boolean) : true;
  }

  /**
   * Generate and save an AI incident report for a thread.
   * @param threadId - The thread ID
   * @param force - If true, skip the auto-report setting check (for manual generation)
   */
  private async generateAndSaveReport(
    threadId: string,
    force = false,
  ): Promise<IncidentReport | null> {
    if (!force) {
      const autoEnabled = await this.isAutoReportEnabled();
      if (!autoEnabled) return null;
    }

    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        user: { select: { displayName: true, email: true, phone: true } },
        order: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            pharmacy: { select: { name: true } },
          },
        },
      },
    });

    if (!thread || thread.messages.length === 0) return null;

    const ctx: SupportContext = {
      userName: thread.user.displayName,
      userPhone: thread.user.phone ?? undefined,
      userEmail: thread.user.email ?? undefined,
      category: thread.category,
      orderId: thread.order?.id,
      orderStatus: thread.order?.status,
      orderPharmacy: thread.order?.pharmacy?.name,
      orderCreatedAt: thread.order?.createdAt?.toLocaleDateString('fr-FR'),
    };

    const aiMessages = thread.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.transcription
          ? `[Transcription du message vocal] ${m.transcription}`
          : m.content,
      }));

    const report = await this.aiService.generateIncidentReport(aiMessages, ctx);

    if (report) {
      await this.prisma.supportThread.update({
        where: { id: threadId },
        data: {
          severity: report.severity,
          summary: report.summary,
          report: report as unknown as Prisma.InputJsonValue,
        },
      });

      if (report.severity === 'HIGH' || report.severity === 'CRITICAL') {
        await this.notifyAdmins(threadId, report);
      }
    }

    return report;
  }

  /**
   * Generate a report manually (admin action). Skips the auto-report setting.
   */
  async generateReportManual(threadId: string): Promise<IncidentReport | null> {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });
    if (!thread) throw new NotFoundException('Conversation introuvable');

    const report = await this.generateAndSaveReport(threadId, true);

    this.logger.log(
      `Manual report generated for thread ${threadId} (severity: ${report?.severity ?? 'unknown'})`,
    );

    return report;
  }

  // ─── Internal ──────────────────────────────────────

  private async notifyAdmins(
    threadId: string,
    report: IncidentReport | null,
  ) {
    // Find all admin users
    const admins = await this.prisma.user.findMany({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true },
    });

    const severity = report?.severity ?? 'UNKNOWN';
    const summary = report?.summary ?? 'Un utilisateur a escaladé une demande de support';

    for (const admin of admins) {
      try {
        await this.notifications.sendPushNotification(
          admin.id,
          `Support ${severity}`,
          summary,
          { type: 'support_thread', threadId },
        );
      } catch {
        // Push notification failure is non-critical
        this.logger.debug(`Failed to notify admin ${admin.id} for thread ${threadId}`);
      }
    }
  }
}

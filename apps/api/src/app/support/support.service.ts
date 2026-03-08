import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma, SupportCategory, SupportThreadStatus } from '@prisma/client';
import { PrismaService } from '../prisma';
import { SupportAiService, IncidentReport } from './support-ai.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SupportContext, buildSystemPrompt } from './prompts/system-prompt';
import { CreateThreadDto } from './dto';

@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: SupportAiService,
    private readonly notifications: NotificationsService,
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

    // 2. Store user's initial message
    await this.prisma.supportMessage.create({
      data: {
        threadId: thread.id,
        role: 'user',
        content: dto.initialMessage,
      },
    });

    this.logger.log(
      `Support thread ${thread.id} created by user ${userId} (${dto.category})`,
    );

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

  async addUserMessage(threadId: string, userId: string, content: string) {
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
      data: { threadId, role: 'user', content },
    });

    // Touch thread updatedAt
    await this.prisma.supportThread.update({
      where: { id: threadId },
      data: { updatedAt: new Date() },
    });

    return message;
  }

  async addAiMessage(threadId: string, content: string) {
    return this.prisma.supportMessage.create({
      data: { threadId, role: 'assistant', content },
    });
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
        content: m.content,
      }));

    return { systemPrompt, messages, context: ctx };
  }

  getAiService(): SupportAiService {
    return this.aiService;
  }

  async resolveThread(userId: string, threadId: string) {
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
    if (thread.userId !== userId)
      throw new ForbiddenException('Accès non autorisé');

    // Generate incident report via AI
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
        content: m.content,
      }));

    const report = await this.aiService.generateIncidentReport(aiMessages, ctx);

    // Update thread with resolution info
    const updated = await this.prisma.supportThread.update({
      where: { id: threadId },
      data: {
        status: SupportThreadStatus.RESOLVED,
        resolvedAt: new Date(),
        severity: report?.severity ?? null,
        summary: report?.summary ?? null,
        report: (report as unknown as Prisma.InputJsonValue) ?? Prisma.JsonNull,
      },
    });

    this.logger.log(
      `Support thread ${threadId} resolved (severity: ${report?.severity ?? 'unknown'})`,
    );

    // Notify admins if high/critical
    if (
      report?.severity === 'HIGH' ||
      report?.severity === 'CRITICAL'
    ) {
      await this.notifyAdmins(thread.id, report);
    }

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

    this.logger.log(`Support thread ${threadId} escalated by user`);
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

    return this.prisma.supportThread.update({
      where: { id: threadId },
      data: { status: SupportThreadStatus.ESCALATED },
    });
  }

  async resolveThreadAdmin(threadId: string) {
    const thread = await this.prisma.supportThread.findUnique({
      where: { id: threadId },
    });
    if (!thread) throw new NotFoundException('Conversation introuvable');

    return this.prisma.supportThread.update({
      where: { id: threadId },
      data: {
        status: SupportThreadStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });
  }

  // ─── Support settings ──────────────────────────────

  async getSupportSettings() {
    const [phoneSetting, aiEnabledSetting] = await Promise.all([
      this.prisma.setting.findUnique({ where: { key: 'supportPhoneNumber' } }),
      this.prisma.setting.findUnique({ where: { key: 'supportAiEnabled' } }),
    ]);

    return {
      supportPhoneNumber:
        (phoneSetting?.value as string) ?? '+33 1 23 45 67 89',
      aiEnabled: aiEnabledSetting
        ? (aiEnabledSetting.value as boolean)
        : true,
    };
  }

  async isAiEnabled(): Promise<boolean> {
    const setting = await this.prisma.setting.findUnique({
      where: { key: 'supportAiEnabled' },
    });
    return setting ? (setting.value as boolean) : true;
  }

  async getMaxAiMessages(): Promise<number> {
    const setting = await this.prisma.setting.findUnique({
      where: { key: 'supportMaxAiMessages' },
    });
    return setting ? (setting.value as number) : 10;
  }

  async getAiMessageCount(threadId: string): Promise<number> {
    return this.prisma.supportMessage.count({
      where: { threadId, role: 'assistant' },
    });
  }

  async autoCloseThread(threadId: string): Promise<IncidentReport | null> {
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

    if (!thread) return null;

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
        role: (m.role === 'user' ? 'user' : 'assistant') as
          | 'user'
          | 'assistant',
        content: m.content,
      }));

    const report = await this.aiService.generateIncidentReport(
      aiMessages,
      ctx,
    );

    await this.prisma.supportThread.update({
      where: { id: threadId },
      data: {
        status: SupportThreadStatus.RESOLVED,
        resolvedAt: new Date(),
        severity: report?.severity ?? null,
        summary: report?.summary ?? null,
        report:
          (report as unknown as Prisma.InputJsonValue) ?? Prisma.JsonNull,
      },
    });

    this.logger.log(
      `Support thread ${threadId} auto-closed (severity: ${report?.severity ?? 'unknown'})`,
    );

    if (
      report?.severity === 'HIGH' ||
      report?.severity === 'CRITICAL'
    ) {
      await this.notifyAdmins(threadId, report);
    }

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

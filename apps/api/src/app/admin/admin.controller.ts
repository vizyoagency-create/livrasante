import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Query,
  Body,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators';
import { CurrentUser } from '../auth/decorators';
import { AdminService } from './admin.service';
import { SupportService } from '../support/support.service';
import { ChatGateway } from '../chat/chat.gateway';
import { SendMessageDto } from '../support/dto';
import {
  AdminPharmaciesQueryDto,
  RejectPharmacyDto,
  AdminDriversQueryDto,
  RejectDriverDto,
  AdminClientsQueryDto,
  AdminOrdersQueryDto,
  ForceStatusDto,
  ReassignDriverDto,
  AddNoteDto,
  AdminPaymentsQueryDto,
  UpdateSettingsDto,
} from './dto';

@ApiTags('Admin')
@ApiBearerAuth('JWT')
@Controller('admin')
@Roles('ADMIN')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly supportService: SupportService,
    private readonly chatGateway: ChatGateway,
  ) {}

  // ─── Dashboard ────────────────────────────────────────

  @Get('dashboard')
  @ApiOperation({ summary: 'Get admin dashboard KPIs' })
  @ApiResponse({ status: 200, description: 'Dashboard data with KPIs and charts' })
  getDashboard() {
    return this.adminService.getDashboard();
  }

  // ─── Pharmacies ───────────────────────────────────────

  @Get('pharmacies')
  @ApiOperation({ summary: 'List pharmacies with filters' })
  getPharmacies(@Query() query: AdminPharmaciesQueryDto) {
    return this.adminService.getPharmacies(query);
  }

  @Get('pharmacies/:id')
  @ApiOperation({ summary: 'Get pharmacy detail' })
  getPharmacy(@Param('id') id: string) {
    return this.adminService.getPharmacy(id);
  }

  @Patch('pharmacies/:id/validate')
  @ApiOperation({ summary: 'Validate a pharmacy' })
  validatePharmacy(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.validatePharmacy(id, adminId);
  }

  @Patch('pharmacies/:id/reject')
  @ApiOperation({ summary: 'Reject a pharmacy' })
  rejectPharmacy(
    @Param('id') id: string,
    @Body() dto: RejectPharmacyDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.rejectPharmacy(id, dto.reason, adminId);
  }

  @Patch('pharmacies/:id/cover-image')
  @ApiOperation({ summary: 'Update pharmacy cover image (admin)' })
  updatePharmacyCoverImage(
    @Param('id') id: string,
    @Body() dto: { coverImageUrl: string | null },
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.updatePharmacyCoverImage(id, dto.coverImageUrl, adminId);
  }

  @Patch('pharmacies/:id/block')
  @ApiOperation({ summary: 'Block a pharmacy' })
  blockPharmacy(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.blockPharmacy(id, adminId);
  }

  @Patch('pharmacies/:id/unblock')
  @ApiOperation({ summary: 'Unblock a pharmacy' })
  unblockPharmacy(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.unblockPharmacy(id, adminId);
  }

  // ─── Drivers ──────────────────────────────────────────

  @Get('drivers')
  @ApiOperation({ summary: 'List drivers with filters' })
  getDrivers(@Query() query: AdminDriversQueryDto) {
    return this.adminService.getDrivers(query);
  }

  @Get('drivers/:id')
  @ApiOperation({ summary: 'Get driver detail with KYC documents' })
  getDriver(@Param('id') id: string) {
    return this.adminService.getDriver(id);
  }

  @Patch('drivers/:id/validate')
  @ApiOperation({ summary: 'Validate driver KYC' })
  validateDriver(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.validateDriver(id, adminId);
  }

  @Patch('drivers/:id/reject')
  @ApiOperation({ summary: 'Reject driver document' })
  rejectDriver(
    @Param('id') id: string,
    @Body() dto: RejectDriverDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.rejectDriver(id, dto.reason, dto.document, adminId);
  }

  @Patch('drivers/:id/block')
  @ApiOperation({ summary: 'Block a driver' })
  blockDriver(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.blockDriver(id, adminId);
  }

  @Patch('drivers/:id/unblock')
  @ApiOperation({ summary: 'Unblock a driver' })
  unblockDriver(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.unblockDriver(id, adminId);
  }

  // ─── Clients ──────────────────────────────────────────

  @Get('clients')
  @ApiOperation({ summary: 'List clients with search' })
  getClients(@Query() query: AdminClientsQueryDto) {
    return this.adminService.getClients(query);
  }

  @Get('clients/:id')
  @ApiOperation({ summary: 'Get client detail' })
  getClient(@Param('id') id: string) {
    return this.adminService.getClient(id);
  }

  @Patch('clients/:id/block')
  @ApiOperation({ summary: 'Block a client' })
  blockClient(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.blockClient(id, adminId);
  }

  @Patch('clients/:id/unblock')
  @ApiOperation({ summary: 'Unblock a client' })
  unblockClient(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.unblockClient(id, adminId);
  }

  // ─── Orders ───────────────────────────────────────────

  @Get('orders')
  @ApiOperation({ summary: 'List all orders with filters' })
  getOrders(@Query() query: AdminOrdersQueryDto) {
    return this.adminService.getOrders(query);
  }

  @Get('orders/:id')
  @ApiOperation({ summary: 'Get order detail with timeline and chat' })
  getOrder(@Param('id') id: string) {
    return this.adminService.getOrder(id);
  }

  @Patch('orders/:id/force-status')
  @ApiOperation({ summary: 'Force order status change (admin override)' })
  forceStatus(
    @Param('id') id: string,
    @Body() dto: ForceStatusDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.forceStatus(id, dto.status, dto.reason, adminId);
  }

  @Patch('orders/:id/reassign')
  @ApiOperation({ summary: 'Reassign order to a different driver' })
  reassignDriver(
    @Param('id') id: string,
    @Body() dto: ReassignDriverDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.reassignDriver(id, dto.driverId, adminId);
  }

  @Post('orders/:id/refund')
  @ApiOperation({ summary: 'Refund an order' })
  refundOrder(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.refundOrder(id, adminId);
  }

  @Post('orders/:id/notes')
  @ApiOperation({ summary: 'Add admin note to an order' })
  addNote(
    @Param('id') id: string,
    @Body() dto: AddNoteDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.addNote(id, dto.content, adminId);
  }

  // ─── Payments ─────────────────────────────────────────

  @Get('payments')
  @ApiOperation({ summary: 'List payments' })
  getPayments(@Query() query: AdminPaymentsQueryDto) {
    return this.adminService.getPayments(query);
  }

  @Get('payments/summary')
  @ApiOperation({ summary: 'Get payments financial summary' })
  getPaymentsSummary(@Query('period') period?: string) {
    return this.adminService.getPaymentsSummary(period);
  }

  // ─── Settings ─────────────────────────────────────────

  @Get('settings')
  @ApiOperation({ summary: 'Get global settings' })
  getSettings() {
    return this.adminService.getSettings();
  }

  @Patch('settings')
  @ApiOperation({ summary: 'Update global settings' })
  updateSettings(
    @Body() dto: UpdateSettingsDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.adminService.updateSettings(dto, adminId);
  }

  // ─── Support ─────────────────────────────────────────

  @Get('support/threads')
  @ApiOperation({ summary: 'List support threads (paginated, filterable)' })
  getSupportThreads(
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('severity') severity?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.supportService.getAllThreads({
      status: status as never,
      category: category as never,
      severity,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get('support/threads/:id')
  @ApiOperation({ summary: 'Get support thread detail with messages' })
  getSupportThread(@Param('id') threadId: string) {
    return this.supportService.getThreadAdmin(threadId);
  }

  @Patch('support/threads/:id/escalate')
  @ApiOperation({ summary: 'Mark support thread as escalated' })
  escalateSupportThread(@Param('id') threadId: string) {
    return this.supportService.escalateThreadAdmin(threadId);
  }

  @Patch('support/threads/:id/resolve')
  @ApiOperation({ summary: 'Mark support thread as resolved (admin)' })
  resolveSupportThread(@Param('id') threadId: string) {
    return this.supportService.resolveThreadAdmin(threadId);
  }

  @Patch('support/threads/:id/client-chat')
  @ApiOperation({ summary: 'Toggle client chat enabled/disabled' })
  toggleClientChat(
    @Param('id') threadId: string,
    @Body() dto: { enabled: boolean },
  ) {
    return this.supportService.toggleClientChat(threadId, dto.enabled);
  }

  @Post('support/threads/:id/messages')
  @ApiOperation({ summary: 'Send admin message into a support thread' })
  async sendSupportMessage(
    @Param('id') threadId: string,
    @Body() dto: SendMessageDto,
    @CurrentUser('id') adminId: string,
  ) {
    const message = await this.supportService.addAdminMessage(
      threadId,
      adminId,
      dto.content,
    );
    // WS emission already handled inside addAdminMessage() — no duplicate here
    return message;
  }

  @Post('support/threads/:id/report')
  @ApiOperation({ summary: 'Generate AI incident report for a support thread' })
  generateSupportReport(@Param('id') threadId: string) {
    return this.supportService.generateReportManual(threadId);
  }

  @Post('support/threads/:id/suggestions')
  @ApiOperation({ summary: 'Get AI-generated reply suggestions for a support thread' })
  async getSupportSuggestions(@Param('id') threadId: string) {
    const enabled = await this.supportService.isAiSuggestionsEnabled();
    if (!enabled) {
      return { suggestions: [] };
    }
    const suggestions = await this.supportService.generateSuggestions(threadId);
    return { suggestions };
  }
}

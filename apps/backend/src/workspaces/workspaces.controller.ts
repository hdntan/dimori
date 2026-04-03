import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import { CurrentUser } from '@backend/auth/decorators/current-user.decorator';
import {
  ActivateMemberDto,
  BulkCreateMembersDto,
  CreateMemberDto,
  UpdateMemberDto,
} from '@backend/workspaces/dto/workspace-member.dto';
import { WorkspacesService } from '@backend/workspaces/workspaces.service';
import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';

@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get()
  async getUserWorkspaces(@AuthToken() token: string) {
    const workspaces = await this.workspacesService.getUserWorkspaces(token);
    return { message: 'Workspaces retrieved', data: workspaces };
  }

  @Post()
  async createWorkspace(@CurrentUser() userId: string, @Body() body: { name: string }) {
    const workspace = await this.workspacesService.createWorkspace(userId, body.name);
    return { message: 'Workspace created', data: workspace };
  }

  @Put(':id')
  async updateWorkspace(
    @AuthToken() token: string,
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { name: string }
  ) {
    // Only OWNER/ADMIN can update workspace (QA Bug #4: MEMBER got 500 instead of 403)
    const role = await this.workspacesService.getUserWorkspaceRole(userId, id);
    if (role !== 'OWNER' && role !== 'ADMIN') {
      throw new ForbiddenException('Only workspace owners and admins can update workspace settings.');
    }
    const workspace = await this.workspacesService.updateWorkspace(token, id, body);
    return { message: 'Workspace updated', data: workspace };
  }

  // --- Member Management ---

  @Get(':id/members')
  async getMembers(
    @AuthToken() token: string,
    @CurrentUser() userId: string,
    @Param('id') workspaceId: string
  ) {
    await this.assertAdminAccess(userId, workspaceId);
    const members = await this.workspacesService.getWorkspaceMembers(token, workspaceId);
    return { message: 'Members retrieved', data: members };
  }

  @Post(':id/members')
  async createMember(
    @CurrentUser() userId: string,
    @Param('id') workspaceId: string,
    @Body() dto: CreateMemberDto
  ) {
    await this.assertAdminAccess(userId, workspaceId);
    const member = await this.workspacesService.createMember(workspaceId, {
      username: dto.username,
      password: dto.password,
      displayName: dto.displayName,
      role: dto.role,
    });
    return { message: 'Member created', data: member };
  }

  @Post(':id/members/bulk')
  async bulkCreateMembers(
    @CurrentUser() userId: string,
    @Param('id') workspaceId: string,
    @Body() dto: BulkCreateMembersDto
  ) {
    await this.assertAdminAccess(userId, workspaceId);
    const members = await this.workspacesService.bulkCreateMembers(
      workspaceId,
      dto.members.map((m) => ({
        username: m.username,
        password: m.password,
        displayName: m.displayName,
        role: m.role,
      }))
    );
    return { message: `${members.length} members created`, data: members };
  }

  @Put(':id/members/:userId')
  async updateMember(
    @CurrentUser() currentUserId: string,
    @Param('id') workspaceId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateMemberDto
  ) {
    await this.assertAdminAccess(currentUserId, workspaceId);
    const result = await this.workspacesService.updateMember(workspaceId, userId, {
      displayName: dto.displayName,
      role: dto.role,
      password: dto.password,
    });
    return { message: 'Member updated', data: result };
  }

  @Delete(':id/members/:userId')
  async removeMember(
    @CurrentUser() currentUserId: string,
    @Param('id') workspaceId: string,
    @Param('userId') userId: string
  ) {
    await this.assertAdminAccess(currentUserId, workspaceId);
    const result = await this.workspacesService.removeMember(workspaceId, userId);
    return { message: 'Member removed', data: result };
  }

  @Put(':id/members/:userId/activate')
  async activateMember(
    @CurrentUser() currentUserId: string,
    @Param('id') workspaceId: string,
    @Param('userId') userId: string,
    @Body() dto: ActivateMemberDto
  ) {
    await this.assertAdminAccess(currentUserId, workspaceId);
    const result = await this.workspacesService.activateMember(workspaceId, userId, dto.isActive);
    return { message: dto.isActive ? 'Member activated' : 'Member deactivated', data: result };
  }

  // --- Helpers ---

  private async assertAdminAccess(userId: string, workspaceId: string) {
    const role = await this.workspacesService.getUserWorkspaceRole(userId, workspaceId);
    if (role !== 'OWNER' && role !== 'ADMIN') {
      throw new ForbiddenException('Only workspace owners and admins can manage members');
    }
  }
}

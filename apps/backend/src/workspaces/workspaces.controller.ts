import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import { CurrentUser } from '@backend/auth/decorators/current-user.decorator';
import { WorkspacesService } from '@backend/workspaces/workspaces.service';
import { Body, Controller, Get, Post } from '@nestjs/common';

@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get()
  async getUserWorkspaces(@AuthToken() token: string) {
    const workspaces = await this.workspacesService.getUserWorkspaces(token);
    return { message: 'Workspaces retrieved', data: workspaces };
  }

  @Post()
  async createWorkspace(
    @CurrentUser() userId: string,
    @Body() body: { name: string }
  ) {
    const workspace = await this.workspacesService.createWorkspace(userId, body.name);
    return { message: 'Workspace created', data: workspace };
  }
}

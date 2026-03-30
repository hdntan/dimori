import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import { ActivityService } from '@backend/activity/activity.service';
import { Controller, Get, Param, Query } from '@nestjs/common';

@Controller()
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get('projects/:projectId/activity')
  async getProjectActivity(
    @AuthToken() token: string,
    @Param('projectId') projectId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number
  ) {
    const activity = await this.activityService.getProjectActivity(
      token,
      projectId,
      limit || 20,
      offset || 0
    );
    return { message: 'Activity retrieved', data: activity };
  }

  @Get('activity')
  async getWorkspaceActivity(
    @AuthToken() token: string,
    @Query('workspaceId') workspaceId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('projectId') projectId?: string,
    @Query('userId') userId?: string,
    @Query('action') action?: string,
    @Query('since') since?: string
  ) {
    const activity = await this.activityService.getWorkspaceActivity(token, workspaceId, {
      limit: limit || 20,
      offset: offset || 0,
      projectId,
      userId,
      action,
      since,
    });
    return { message: 'Workspace activity retrieved', data: activity };
  }
}

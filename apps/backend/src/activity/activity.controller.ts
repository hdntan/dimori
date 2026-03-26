import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import { ActivityService } from '@backend/activity/activity.service';
import { Controller, Get, Param, Query } from '@nestjs/common';

@Controller('projects/:projectId/activity')
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get()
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
}

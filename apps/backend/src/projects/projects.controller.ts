import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import { CreateProjectDto, UpdateProjectDto } from '@backend/projects/dto/project.dto';
import { ProjectsService } from '@backend/projects/projects.service';
import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async getWorkspaceProjects(
    @AuthToken() token: string,
    @Query('workspaceId') workspaceId: string
  ) {
    const projects = await this.projectsService.getWorkspaceProjects(token, workspaceId);
    return { message: 'Projects retrieved', data: projects };
  }

  @Get(':id')
  async getProject(@AuthToken() token: string, @Param('id') id: string) {
    const project = await this.projectsService.getProjectById(token, id);
    return { message: 'Project retrieved', data: project };
  }

  @Post()
  async createProject(@AuthToken() token: string, @Body() dto: CreateProjectDto) {
    const project = await this.projectsService.createProject(token, {
      workspaceId: dto.workspaceId,
      name: dto.name,
      description: dto.description,
      startDate: dto.startDate,
      endDate: dto.endDate,
    });
    return { message: 'Project created', data: project };
  }

  @Put(':id')
  async updateProject(
    @AuthToken() token: string,
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto
  ) {
    const updates: Record<string, unknown> = {};
    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.description !== undefined) updates.description = dto.description;
    if (dto.status !== undefined) updates.status = dto.status;
    if (dto.startDate !== undefined) updates.start_date = dto.startDate;
    if (dto.endDate !== undefined) updates.end_date = dto.endDate;

    const project = await this.projectsService.updateProject(token, id, updates);
    return { message: 'Project updated', data: project };
  }

  @Delete(':id')
  async deleteProject(@AuthToken() token: string, @Param('id') id: string) {
    await this.projectsService.deleteProject(token, id);
    return { message: 'Project deleted' };
  }
}

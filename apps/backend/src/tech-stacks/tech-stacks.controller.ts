import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { CreateTechStackDto } from './dto/tech-stack.dto';
import { TechStacksService } from './tech-stacks.service';

@Controller('workspaces/:workspaceId/tech-stacks')
export class TechStacksController {
  constructor(private readonly techStacksService: TechStacksService) {}

  @Get()
  async getTechStacks(@Param('workspaceId') workspaceId: string) {
    const data = await this.techStacksService.getTechStacks(workspaceId);
    return { message: 'Tech stacks retrieved', data };
  }

  @Post()
  async createTechStack(
    @Param('workspaceId') workspaceId: string,
    @Body() dto: CreateTechStackDto
  ) {
    const data = await this.techStacksService.createTechStack(workspaceId, dto);
    return { message: 'Tech stack created', data };
  }

  @Delete(':techStackId')
  @HttpCode(HttpStatus.OK)
  async deleteTechStack(
    @Param('workspaceId') workspaceId: string,
    @Param('techStackId') techStackId: string
  ) {
    await this.techStacksService.deleteTechStack(workspaceId, techStackId);
    return { message: 'Tech stack deleted' };
  }
}

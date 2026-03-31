import { CurrentUser } from '@backend/auth/decorators/current-user.decorator';
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put } from '@nestjs/common';
import { CreateServerDto, UpdateServerDto } from './dto/server.dto';
import { ServersService } from './servers.service';

@Controller('workspaces/:workspaceId/servers')
export class ServersController {
  constructor(private readonly serversService: ServersService) {}

  @Get()
  async getServers(@Param('workspaceId') workspaceId: string) {
    const data = await this.serversService.getServers(workspaceId);
    return { message: 'Servers retrieved', data };
  }

  @Get(':serverId')
  async getServer(
    @Param('workspaceId') workspaceId: string,
    @Param('serverId') serverId: string
  ) {
    const data = await this.serversService.getServer(workspaceId, serverId);
    return { message: 'Server retrieved', data };
  }

  @Post()
  async createServer(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string,
    @Body() dto: CreateServerDto
  ) {
    const data = await this.serversService.createServer(workspaceId, userId, dto);
    return { message: 'Server created', data };
  }

  @Put(':serverId')
  async updateServer(
    @Param('workspaceId') workspaceId: string,
    @Param('serverId') serverId: string,
    @Body() dto: UpdateServerDto
  ) {
    const data = await this.serversService.updateServer(workspaceId, serverId, dto);
    return { message: 'Server updated', data };
  }

  @Delete(':serverId')
  @HttpCode(HttpStatus.OK)
  async deleteServer(
    @Param('workspaceId') workspaceId: string,
    @Param('serverId') serverId: string
  ) {
    await this.serversService.deleteServer(workspaceId, serverId);
    return { message: 'Server deleted' };
  }
}

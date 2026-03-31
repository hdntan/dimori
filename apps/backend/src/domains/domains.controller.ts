import { CurrentUser } from '@backend/auth/decorators/current-user.decorator';
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put } from '@nestjs/common';
import { CreateDomainDto, UpdateDomainDto } from './dto/domain.dto';
import { DomainsService } from './domains.service';

@Controller('workspaces/:workspaceId/domains')
export class DomainsController {
  constructor(private readonly domainsService: DomainsService) {}

  @Get()
  async getDomains(@Param('workspaceId') workspaceId: string) {
    const data = await this.domainsService.getDomains(workspaceId);
    return { message: 'Domains retrieved', data };
  }

  @Get(':domainId')
  async getDomain(
    @Param('workspaceId') workspaceId: string,
    @Param('domainId') domainId: string
  ) {
    const data = await this.domainsService.getDomain(workspaceId, domainId);
    return { message: 'Domain retrieved', data };
  }

  @Post()
  async createDomain(
    @Param('workspaceId') workspaceId: string,
    @CurrentUser() userId: string,
    @Body() dto: CreateDomainDto
  ) {
    const data = await this.domainsService.createDomain(workspaceId, userId, dto);
    return { message: 'Domain created', data };
  }

  @Put(':domainId')
  async updateDomain(
    @Param('workspaceId') workspaceId: string,
    @Param('domainId') domainId: string,
    @Body() dto: UpdateDomainDto
  ) {
    const data = await this.domainsService.updateDomain(workspaceId, domainId, dto);
    return { message: 'Domain updated', data };
  }

  @Delete(':domainId')
  @HttpCode(HttpStatus.OK)
  async deleteDomain(
    @Param('workspaceId') workspaceId: string,
    @Param('domainId') domainId: string
  ) {
    await this.domainsService.deleteDomain(workspaceId, domainId);
    return { message: 'Domain deleted' };
  }
}

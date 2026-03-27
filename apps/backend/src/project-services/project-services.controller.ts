import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import {
  BatchDecryptDto,
  CreateServiceDto,
  DecryptSecretDto,
  EncryptSecretDto,
  UpdateServiceDto,
} from '@backend/project-services/dto/service.dto';
import { ProjectServicesService } from '@backend/project-services/project-services.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';

@Controller('projects/:projectId/services')
export class ProjectServicesController {
  constructor(private readonly projectServicesService: ProjectServicesService) {}

  @Get()
  async getProjectServices(@AuthToken() token: string, @Param('projectId') projectId: string) {
    const services = await this.projectServicesService.getProjectServices(token, projectId);
    return { message: 'Services retrieved', data: services };
  }

  @Get(':id')
  async getService(
    @AuthToken() token: string,
    @Param('projectId') projectId: string,
    @Param('id') serviceId: string
  ) {
    const service = await this.projectServicesService.getServiceById(token, projectId, serviceId);
    return { message: 'Service retrieved', data: service };
  }

  @Post()
  async createService(
    @AuthToken() token: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateServiceDto
  ) {
    const service = await this.projectServicesService.createService(token, projectId, dto as any);
    return { message: 'Service created', data: service };
  }

  @Put(':id')
  async updateService(
    @AuthToken() token: string,
    @Param('projectId') projectId: string,
    @Param('id') serviceId: string,
    @Body() dto: UpdateServiceDto
  ) {
    const service = await this.projectServicesService.updateService(
      token,
      projectId,
      serviceId,
      dto as any
    );
    return { message: 'Service updated', data: service };
  }

  @Delete(':id')
  async deleteService(
    @AuthToken() token: string,
    @Param('projectId') projectId: string,
    @Param('id') serviceId: string
  ) {
    await this.projectServicesService.deleteService(token, projectId, serviceId);
    return { message: 'Service deleted' };
  }

  @Post(':id/encrypt-secret')
  @HttpCode(HttpStatus.OK)
  async encryptSecret(
    @AuthToken() token: string,
    @Param('projectId') projectId: string,
    @Param('id') serviceId: string,
    @Body() dto: EncryptSecretDto
  ) {
    const result = await this.projectServicesService.encryptSecret(
      token,
      projectId,
      serviceId,
      dto.field,
      dto.environment,
      dto.content,
      dto.superPassword
    );
    return { message: 'Secret encrypted and saved', data: result };
  }

  @Post(':id/decrypt-secret')
  @HttpCode(HttpStatus.OK)
  async decryptSecret(
    @AuthToken() token: string,
    @Param('projectId') projectId: string,
    @Param('id') serviceId: string,
    @Body() dto: DecryptSecretDto
  ) {
    const result = await this.projectServicesService.decryptSecret(
      token,
      projectId,
      serviceId,
      dto.field,
      dto.environment,
      dto.superPassword
    );
    return { message: 'Secret decrypted', data: result };
  }

  @Post('batch-decrypt')
  @HttpCode(HttpStatus.OK)
  async batchDecrypt(
    @AuthToken() token: string,
    @Param('projectId') projectId: string,
    @Body() dto: BatchDecryptDto
  ) {
    const result = await this.projectServicesService.batchDecrypt(
      token,
      projectId,
      dto.superPassword
    );
    return { message: 'Batch decrypt complete', data: result };
  }

  // Env version history
  @Get(':id/env-versions')
  async getEnvVersions(
    @AuthToken() token: string,
    @Param('id') serviceId: string,
    @Query('environment') environment: string
  ) {
    const versions = await this.projectServicesService.getEnvVersions(
      token,
      serviceId,
      environment
    );
    return { message: 'Env versions retrieved', data: versions };
  }

  @Post(':id/env-versions/:versionId/decrypt')
  @HttpCode(HttpStatus.OK)
  async decryptEnvVersion(
    @AuthToken() token: string,
    @Param('versionId') versionId: string,
    @Body() dto: DecryptSecretDto
  ) {
    const result = await this.projectServicesService.decryptEnvVersion(
      token,
      versionId,
      dto.superPassword
    );
    return { message: 'Version decrypted', data: result };
  }
}

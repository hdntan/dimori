import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { CreateOfficeLocationDto } from './dto/office-location.dto';
import { OfficeLocationsService } from './office-locations.service';

@Controller('workspaces/:workspaceId/office-locations')
export class OfficeLocationsController {
  constructor(private readonly officeLocationsService: OfficeLocationsService) {}

  @Get()
  async getLocations(@Param('workspaceId') workspaceId: string) {
    const data = await this.officeLocationsService.getLocations(workspaceId);
    return { message: 'Office locations retrieved', data };
  }

  @Post()
  async createLocation(
    @Param('workspaceId') workspaceId: string,
    @Body() dto: CreateOfficeLocationDto
  ) {
    const data = await this.officeLocationsService.createLocation(workspaceId, dto);
    return { message: 'Office location created', data };
  }

  @Delete(':locationId')
  @HttpCode(HttpStatus.OK)
  async deleteLocation(
    @Param('workspaceId') workspaceId: string,
    @Param('locationId') locationId: string
  ) {
    await this.officeLocationsService.deleteLocation(workspaceId, locationId);
    return { message: 'Office location deleted' };
  }
}

import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';
import { OfficeLocationsController } from './office-locations.controller';
import { OfficeLocationsService } from './office-locations.service';

@Module({
  imports: [SupabaseModule],
  controllers: [OfficeLocationsController],
  providers: [OfficeLocationsService],
  exports: [OfficeLocationsService],
})
export class OfficeLocationsModule {}

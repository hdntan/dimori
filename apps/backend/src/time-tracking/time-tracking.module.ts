import { OfficeLocationsModule } from '@backend/office-locations/office-locations.module';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';
import { TimeTrackingController } from './time-tracking.controller';
import { TimeTrackingService } from './time-tracking.service';

@Module({
  imports: [SupabaseModule, OfficeLocationsModule],
  controllers: [TimeTrackingController],
  providers: [TimeTrackingService],
  exports: [TimeTrackingService],
})
export class TimeTrackingModule {}

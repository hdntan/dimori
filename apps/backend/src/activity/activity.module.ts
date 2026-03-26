import { ActivityController } from '@backend/activity/activity.controller';
import { ActivityService } from '@backend/activity/activity.service';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [SupabaseModule],
  controllers: [ActivityController],
  providers: [ActivityService],
  exports: [ActivityService],
})
export class ActivityModule {}

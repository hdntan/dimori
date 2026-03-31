import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';
import { TechStacksController } from './tech-stacks.controller';
import { TechStacksService } from './tech-stacks.service';

@Module({
  imports: [SupabaseModule],
  controllers: [TechStacksController],
  providers: [TechStacksService],
  exports: [TechStacksService],
})
export class TechStacksModule {}

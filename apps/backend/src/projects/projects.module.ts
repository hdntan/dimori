import { ProjectsController } from '@backend/projects/projects.controller';
import { ProjectsService } from '@backend/projects/projects.service';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [SupabaseModule],
  controllers: [ProjectsController],
  providers: [ProjectsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}

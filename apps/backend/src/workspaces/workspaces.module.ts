import { WorkspacesController } from '@backend/workspaces/workspaces.controller';
import { WorkspacesService } from '@backend/workspaces/workspaces.service';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [SupabaseModule],
  controllers: [WorkspacesController],
  providers: [WorkspacesService],
  exports: [WorkspacesService],
})
export class WorkspacesModule {}

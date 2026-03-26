import { ProjectServicesController } from '@backend/project-services/project-services.controller';
import { ProjectServicesService } from '@backend/project-services/project-services.service';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { VaultModule } from '@backend/vault/vault.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [SupabaseModule, VaultModule],
  controllers: [ProjectServicesController],
  providers: [ProjectServicesService],
  exports: [ProjectServicesService],
})
export class ProjectServicesModule {}

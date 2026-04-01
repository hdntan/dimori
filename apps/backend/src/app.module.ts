import { ActivityModule } from '@backend/activity/activity.module';
import { AppController } from '@backend/app.controller';
import { AppService } from '@backend/app.service';
import { AuthModule } from '@backend/auth/auth.module';
import { DomainsModule } from '@backend/domains/domains.module';
import { JwtAuthGuard } from '@backend/auth/jwt-auth.guard';
import { HealthModule } from '@backend/health/health.module';
import { OfficeLocationsModule } from '@backend/office-locations/office-locations.module';
import { ProjectServicesModule } from '@backend/project-services/project-services.module';
import { ProjectsModule } from '@backend/projects/projects.module';
import { SearchModule } from '@backend/search/search.module';
import { ServersModule } from '@backend/servers/servers.module';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { TechStacksModule } from '@backend/tech-stacks/tech-stacks.module';
import { TimeTrackingModule } from '@backend/time-tracking/time-tracking.module';
import { VaultModule } from '@backend/vault/vault.module';
import { WorkspacesModule } from '@backend/workspaces/workspaces.module';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, Reflector } from '@nestjs/core';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      ignoreEnvFile: false,
    }),
    HealthModule,
    SupabaseModule,
    AuthModule,
    VaultModule,
    ProjectsModule,
    ProjectServicesModule,
    ActivityModule,
    WorkspacesModule,
    SearchModule,
    ServersModule,
    DomainsModule,
    TechStacksModule,
    TimeTrackingModule,
    OfficeLocationsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useFactory: (reflector: Reflector, configService: ConfigService) => {
        return new JwtAuthGuard(reflector, configService);
      },
      inject: [Reflector, ConfigService],
    },
  ],
})
export class AppModule {}

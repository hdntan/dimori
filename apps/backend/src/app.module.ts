import { AppController } from '@backend/app.controller';
import { AppService } from '@backend/app.service';
import { HealthModule } from '@backend/health/health.module';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      ignoreEnvFile: false,
    }),
    HealthModule,
    SupabaseModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

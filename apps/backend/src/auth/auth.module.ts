import { AuthController } from '@backend/auth/auth.controller';
import { AuthService } from '@backend/auth/auth.service';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [SupabaseModule],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}

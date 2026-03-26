import { CryptoService } from '@backend/vault/crypto.service';
import { VaultController } from '@backend/vault/vault.controller';
import { VaultService } from '@backend/vault/vault.service';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [SupabaseModule],
  controllers: [VaultController],
  providers: [VaultService, CryptoService],
  exports: [VaultService, CryptoService],
})
export class VaultModule {}

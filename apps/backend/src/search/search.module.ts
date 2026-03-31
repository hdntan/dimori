import { SearchController } from '@backend/search/search.controller';
import { SearchService } from '@backend/search/search.service';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [SupabaseModule],
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}

import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import { SearchService } from '@backend/search/search.service';
import { BadRequestException, Controller, Get, Query } from '@nestjs/common';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  async search(
    @AuthToken() token: string,
    @Query('q') q: string,
    @Query('workspaceId') workspaceId: string,
    @Query('type') type?: string,
    @Query('status') status?: string
  ) {
    if (!q || q.trim().length < 2) {
      throw new BadRequestException('Query parameter "q" must be at least 2 characters');
    }
    if (!workspaceId) {
      throw new BadRequestException('Query parameter "workspaceId" is required');
    }

    const results = await this.searchService.search(token, workspaceId, q.trim(), {
      type,
      status,
    });

    return { message: 'Search results', data: results };
  }
}

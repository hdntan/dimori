/**
 * Shared types for Dimori monorepo
 * Infrastructure types shared between frontend and backend
 */
export interface ApiResponse<T> {
    data: T;
    message?: string;
    error?: string;
}
export interface PaginationParams {
    page: number;
    limit: number;
}
export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
}
export interface BaseEntity {
    id: string | number;
    createdAt: Date;
    updatedAt: Date;
}
//# sourceMappingURL=index.d.ts.map
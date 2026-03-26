/**
 * Shared types for CursorRuleCraft monorepo
 * This package contains common types shared between frontend and backend
 */
/**
 * Git provider types
 */
export declare const GitProvider: {
    readonly GITHUB: "GITHUB";
    readonly GITLAB: "GITLAB";
    readonly BITBUCKET: "BITBUCKET";
};
export type GitProviderType = (typeof GitProvider)[keyof typeof GitProvider];
export declare const RULE_TYPES: {
    readonly PROJECT_RULE: "PROJECT_RULE";
    readonly USER_RULE: "USER_RULE";
    readonly COMMAND: "COMMAND";
};
export type RuleType = (typeof RULE_TYPES)[keyof typeof RULE_TYPES];
export type ApplyMode = 'always' | 'intelligent' | 'specific' | 'manual';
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
export type Database = {
    public: {
        Tables: {
            users: {
                Row: {
                    id: string;
                    name: string;
                    picture: string | null;
                    username: string;
                    email: string;
                    locale: string;
                    email_verified: boolean;
                    two_factor_enabled: boolean;
                    provider: 'email' | 'github' | 'google' | 'openid';
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id: string;
                    name: string;
                    picture?: string | null;
                    username: string;
                    email: string;
                    locale?: string;
                    email_verified?: boolean;
                    two_factor_enabled?: boolean;
                    provider?: 'email' | 'github' | 'google' | 'openid';
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    name?: string;
                    picture?: string | null;
                    username?: string;
                    email?: string;
                    locale?: string;
                    email_verified?: boolean;
                    two_factor_enabled?: boolean;
                    provider?: 'email' | 'github' | 'google' | 'openid';
                    updated_at?: string;
                };
            };
        };
        Views: Record<string, never>;
        Functions: Record<string, never>;
        Enums: {
            auth_provider: 'email' | 'github' | 'google' | 'openid';
        };
    };
};
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type Inserts<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert'];
export type Updates<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update'];
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T];
export type User = Tables<'users'>;
export type UserInsert = Inserts<'users'>;
export type UserUpdate = Updates<'users'>;
export type AuthProvider = 'email' | 'github' | 'google' | 'openid';
//# sourceMappingURL=index.d.ts.map
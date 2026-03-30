/**
 * Shared types for Dimori monorepo
 * Infrastructure types shared between frontend and backend
 */
// ============================================================================
// Project Management Types
// ============================================================================
export const ProjectStatus = {
    ACTIVE: 'ACTIVE',
    ARCHIVED: 'ARCHIVED',
    ON_HOLD: 'ON_HOLD',
    COMPLETED: 'COMPLETED',
};
export const ServiceType = {
    BACKEND: 'BACKEND',
    FRONTEND: 'FRONTEND',
    WORKER: 'WORKER',
    DATABASE: 'DATABASE',
    CACHE: 'CACHE',
    QUEUE: 'QUEUE',
    GATEWAY: 'GATEWAY',
    OTHER: 'OTHER',
};
export const Environment = {
    LOCAL: 'local',
    DEV: 'dev',
    PRODUCTION: 'production',
};
//# sourceMappingURL=index.js.map
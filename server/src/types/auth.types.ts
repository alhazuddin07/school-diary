export const USER_ROLES = [
    "admin",
    "teacher",
    "student",
    "parent",
    "activityCoordinator",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface AuthenticatedUser {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    isActive: boolean;
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthenticatedUser;
        }
    }
}

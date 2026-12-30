import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

import { getDatabase } from "../../config/database.js";
import { env } from "../../config/env.js";

const createAuth = () => {
    const db = getDatabase();
    const isProductionHttps =
        env.NODE_ENV === "production" &&
        env.BETTER_AUTH_URL.startsWith("https://");

    return betterAuth({
        baseURL: env.BETTER_AUTH_URL,
        basePath: "/api/v1/auth",
        ...(env.BETTER_AUTH_SECRET ? { secret: env.BETTER_AUTH_SECRET } : {}),
        database: mongodbAdapter(db),

        trustedOrigins: env.trustedOrigins,

        emailAndPassword: {
            enabled: true,
            minPasswordLength: 8,
        },

        advanced: {
            useSecureCookies: isProductionHttps,
            defaultCookieAttributes: {
                httpOnly: true,
                sameSite: isProductionHttps ? "none" : "lax",
                secure: isProductionHttps,
            },
        },

        user: {
            modelName: "users",

            additionalFields: {
                role: {
                    type: "string",
                    required: false,
                    defaultValue: "student",
                    input: false,
                },

                isActive: {
                    type: "boolean",
                    required: false,
                    defaultValue: true,
                    input: false,
                },
            },
        },

        session: {
            modelName: "sessions",
        },

        account: {
            modelName: "accounts",
        },

        verification: {
            modelName: "verifications",
        },
    });
};

let cachedAuth: ReturnType<typeof createAuth> | null = null;

export const getAuth = () => {
    if (cachedAuth) {
        return cachedAuth;
    }

    cachedAuth = createAuth();
    return cachedAuth;
};

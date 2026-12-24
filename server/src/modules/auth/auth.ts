
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

import { getDatabase } from "../../config/database.js";
import { env } from "../../config/env.js";

export const getAuth = () => {
    const db = getDatabase();

    return betterAuth({
        baseURL: "http://localhost:5000",
        basePath: "/api/v1/auth",
        database: mongodbAdapter(db),

        trustedOrigins: [env.CLIENT_URL],

        emailAndPassword: {
            enabled: true,
            minPasswordLength: 8,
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

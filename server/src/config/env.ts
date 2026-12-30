import { z } from "zod";

const envSchema = z.object({
    PORT: z.coerce.number().default(5000),

    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),

    CLIENT_URL: z.string().url(),

    BETTER_AUTH_URL: z.string().url().optional(),

    BETTER_AUTH_SECRET: z
        .string()
        .min(32, "BETTER_AUTH_SECRET must be at least 32 characters")
        .optional(),

    TRUSTED_ORIGINS: z.string().optional(),

    MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

    DB_NAME: z.string().min(1, "DB_NAME is required"),
}).superRefine((data, ctx) => {
    if (data.NODE_ENV === "production") {
        if (!data.BETTER_AUTH_URL) {
            ctx.addIssue({
                code: "custom",
                path: ["BETTER_AUTH_URL"],
                message:
                    "BETTER_AUTH_URL is required in production (set your permanent backend URL).",
            });
        }

        if (!data.BETTER_AUTH_SECRET) {
            ctx.addIssue({
                code: "custom",
                path: ["BETTER_AUTH_SECRET"],
                message:
                    "BETTER_AUTH_SECRET is required in production and must be at least 32 characters.",
            });
        }
    }
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
    console.error("Invalid environment variables:");

    console.error(z.treeifyError(parsedEnv.error));

    process.exit(1);
}

const raw = parsedEnv.data;

const extraOrigins = (raw.TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const trustedOrigins = Array.from(new Set([raw.CLIENT_URL, ...extraOrigins]));

export const env = {
    ...raw,
    BETTER_AUTH_URL: raw.BETTER_AUTH_URL ?? `http://localhost:${raw.PORT}`,
    trustedOrigins,
};

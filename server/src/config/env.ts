
import { z } from "zod";

const envSchema = z.object({
    PORT: z.coerce.number().default(5000),

    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),

    CLIENT_URL: z.string().url(),

    MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

    DB_NAME: z.string().min(1, "DB_NAME is required"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
    console.error("Invalid environment variables:");

    console.error(
        z.treeifyError(parsedEnv.error)
    );

    process.exit(1);
}

export const env = parsedEnv.data;

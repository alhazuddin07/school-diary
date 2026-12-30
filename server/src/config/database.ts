
import { MongoClient, type Db, type Collection, type Document } from "mongodb";
import { env } from "./env.js";
import { COLLECTIONS } from "./collections.js";

const client = new MongoClient(env.MONGODB_URI);

let database: Db | null = null;
let connectionPromise: Promise<Db> | null = null;

export const connectDatabase = async (): Promise<Db> => {
    if (database) {
        return database;
    }

    if (!connectionPromise) {
        connectionPromise = (async () => {
            try {
                await client.connect();

                database = client.db(env.DB_NAME);

                console.log(`MongoDB connected successfully: ${env.DB_NAME}`);

                return database;
            } catch (error) {
                connectionPromise = null;
                console.error("MongoDB connection failed:", error);
                throw error;
            }
        })();
    }

    return connectionPromise;
};

export const getDatabase = (): Db => {
    if (!database) {
        throw new Error(
            "Database is not connected. Call connectDatabase() first."
        );
    }

    return database;
};

// Get a collection using its centralized collection name
export const getCollection = <T extends Document = Document>(
    collectionName: (typeof COLLECTIONS)[keyof typeof COLLECTIONS]
): Collection<T> => {
    return getDatabase().collection<T>(collectionName);
};

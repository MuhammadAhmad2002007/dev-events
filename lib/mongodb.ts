import mongoose, { type ConnectOptions, type Mongoose } from "mongoose";

// Server-only module. Mongoose relies on Node.js APIs and must never be
// imported into Client Components.

// The cached connection is stored on `globalThis` so it survives Next.js
// hot-reloads in development. Without a shared cache, each reload would open a
// new connection pool and quickly exhaust MongoDB's connection limit.
interface MongooseCache {
  /** Resolved default connection, or `null` before the first successful connect. */
  conn: Mongoose | null;
  /** In-flight connect promise, so concurrent callers share one connection. */
  promise: Promise<Mongoose> | null;
}

declare global {
  // `var` is required to attach a property to `globalThis` from a module.
  var _mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache =
  globalThis._mongooseCache ??
  (globalThis._mongooseCache = { conn: null, promise: null });

/**
 * Returns a cached Mongoose connection, opening one on the first call.
 *
 * Safe to call from anywhere on the server (Route Handlers, Server Actions,
 * Server Components): repeated calls reuse the same connection, and concurrent
 * calls await a single in-flight promise instead of racing to connect.
 *
 * @throws If `MONGODB_URI` is missing or the initial connection fails.
 */
export async function connectToDatabase(): Promise<Mongoose> {
  // A live connection already exists: reuse it.
  if (cached.conn) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('Missing environment variable: "MONGODB_URI"');
  }

  // Start a connection only when none is already pending.
  if (!cached.promise) {
    const options: ConnectOptions = {
      // Fail fast instead of queuing operations while disconnected.
      bufferCommands: false,
      // Bound how long to wait for a server before surfacing an error.
      serverSelectionTimeoutMS: 10_000,
    };

    cached.promise = mongoose.connect(uri, options);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    // Clear the rejected promise so the next call can retry, instead of
    // returning the same failure for the lifetime of the process.
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

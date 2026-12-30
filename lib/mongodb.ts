import { getServers, promises as dnsPromises } from "node:dns";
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

// Used only when the machine's configured DNS servers are unreachable.
const FALLBACK_DNS_SERVERS = ["223.5.5.5", "8.8.8.8"];

/**
 * DNS servers to hand to the explicit resolver.
 *
 * A VPN, proxy, or virtual adapter can leave Node pointed at a dead loopback
 * DNS server (`127.0.0.1`). When every configured server is loopback, fall
 * back to public resolvers.
 */
function usableDnsServers(): string[] {
  const configured = getServers();
  const hasUsableServer = configured.some(
    (server) => server !== "127.0.0.1" && server !== "::1",
  );
  return hasUsableServer ? configured : FALLBACK_DNS_SERVERS;
}

const SRV_URI_PATTERN =
  /^mongodb\+srv:\/\/([^@/]*)@([^/?]+)(\/[^?]*)?(?:\?(.*))?$/;

/**
 * Rewrites a `mongodb+srv://` URI into an equivalent `mongodb://` URI whose
 * seed list was resolved explicitly.
 *
 * The driver resolves SRV/TXT records through Node's default DNS channel,
 * which on some machines (a stale loopback nameserver) refuses every query
 * even though the operating system resolves names fine. An explicit `Resolver`
 * gets its own channel and works, so we use it to discover the shard hosts and
 * connect with a normal URI. Non-SRV URIs are returned unchanged.
 */
async function resolveSrvUri(uri: string): Promise<string> {
  const match = SRV_URI_PATTERN.exec(uri);
  if (!match) {
    return uri;
  }

  const [, userinfo, host, rawPath, rawQuery] = match;
  const path = rawPath || "/";
  const params = new URLSearchParams(rawQuery ?? "");

  const resolver = new dnsPromises.Resolver();
  resolver.setServers(usableDnsServers());

  const [srvRecords, txtRecords] = await Promise.all([
    resolver.resolveSrv(`_mongodb._tcp.${host}`),
    // TXT is optional; some deployments omit it.
    resolver.resolveTxt(host).catch(() => [] as string[][]),
  ]);

  if (srvRecords.length === 0) {
    return uri;
  }

  const hosts = srvRecords
    .map((record) => `${record.name}:${record.port}`)
    .join(",");

  // `mongodb+srv://` implies TLS, but a plain `mongodb://` URI does not.
  if (!params.has("tls") && !params.has("ssl")) {
    params.set("tls", "true");
  }
  // Atlas (and others) publish options such as `authSource`/`replicaSet` in a
  // TXT record. Values already present in the URI win.
  for (const chunks of txtRecords) {
    for (const option of chunks.join("").split("&")) {
      const [key, value] = option.split("=");
      if (key && value && !params.has(key)) {
        params.set(key, value);
      }
    }
  }

  const credentials = userinfo ? `${userinfo}@` : "";
  return `mongodb://${credentials}${hosts}${path}?${params.toString()}`;
}

/**
 * Returns a cached Mongoose connection, opening one on the first call.
 *
 * Safe to call from anywhere on the server (Route Handlers, Server Actions,
 * Server Components): repeated calls reuse the same connection, and concurrent
 * calls await a single in-flight promise instead of racing to connect.
 *
 * @throws If `MONGODB_URI` is missing or the initial connection fails.
 */
export async function connectDb(): Promise<Mongoose> {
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

    cached.promise = resolveSrvUri(uri)
      .catch((error) => {
        // Manual resolution failed; let the driver try the original URI.
        console.error(
          "Could not resolve the MongoDB SRV record, using the original URI:",
          error,
        );
        return uri;
      })
      .then((target) => mongoose.connect(target, options));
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

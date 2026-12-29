import { SeverityNumber } from "@opentelemetry/api-logs";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";

// Server-only. Dedicated logger for PostHog Logs: only lines emitted through
// `posthogLogger` are exported. The app's existing loggers/console are untouched.

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

function createProvider(): LoggerProvider | null {
  const missing = !token
    ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"
    : !host
      ? "NEXT_PUBLIC_POSTHOG_HOST"
      : null;
  if (missing) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
      );
    }
    return null;
  }

  return new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": "next-project" }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host!.replace(/\/+$/, "")}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }),
      }),
    ],
  });
}

export const loggerProvider = createProvider();

// Take the logger from the provider we construct, not the global `logs` API.
const logger = loggerProvider?.getLogger("next-project");

export function logServerStarted() {
  logger?.emit({
    body: "Next.js server started",
    severityNumber: SeverityNumber.INFO,
    severityText: "INFO",
    attributes: {
      runtime: process.env.NEXT_RUNTIME ?? "nodejs",
      environment: process.env.NODE_ENV ?? "unknown",
    },
  });
}

let shutdownHooked = false;

// Flush only at shutdown, with a bounded wait; never blocks startup.
export function flushLogsOnShutdown() {
  if (!loggerProvider || shutdownHooked) return;
  shutdownHooked = true;

  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => {
      const timeout = new Promise((resolve) => {
        setTimeout(resolve, 3000).unref();
      });
      Promise.race([loggerProvider.shutdown(), timeout])
        .catch(() => {})
        .finally(() => {
          process.kill(process.pid, signal);
        });
    });
  }
}

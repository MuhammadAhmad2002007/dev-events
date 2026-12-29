export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Fire-and-forget: log delivery never delays the server from booting.
    try {
      const { logServerStarted, flushLogsOnShutdown } = await import(
        "./lib/posthog-logs"
      );
      logServerStarted();
      flushLogsOnShutdown();
    } catch (error) {
      console.warn("PostHog log capture failed to initialize", error);
    }
  }
}

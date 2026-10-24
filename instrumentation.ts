export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { installGracefulShutdown } = await import("@/lib/runtime/shutdown");
    installGracefulShutdown();
  }
}

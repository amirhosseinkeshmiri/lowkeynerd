import "server-only";
import { closeAllChatStreams } from "@/lib/chat/bus";
import { db } from "@/lib/db";

const state = globalThis as unknown as {
  lowkeynerdShutdownInstalled?: boolean;
  lowkeynerdShuttingDown?: boolean;
};

export function installGracefulShutdown() {
  if (state.lowkeynerdShutdownInstalled) return;
  state.lowkeynerdShutdownInstalled = true;

  const shutdown = async (signal: NodeJS.Signals) => {
    if (state.lowkeynerdShuttingDown) return;
    state.lowkeynerdShuttingDown = true;
    console.info(`[runtime] ${signal} received; closing active resources.`);

    closeAllChatStreams();
    const forceExit = setTimeout(() => {
      console.error("[runtime] Graceful shutdown timed out.");
      process.exit(1);
    }, 8_000);
    forceExit.unref();

    try {
      await db.$disconnect();
      clearTimeout(forceExit);
      process.exit(0);
    } catch (error) {
      clearTimeout(forceExit);
      console.error("[runtime] Database shutdown failed", error);
      process.exit(1);
    }
  };

  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));
}

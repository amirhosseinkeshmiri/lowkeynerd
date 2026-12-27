import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required.");
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      max: env.databasePoolMax,
      connectionTimeoutMillis: env.databaseConnectTimeoutMs,
      idleTimeoutMillis: 30_000,
    }),
  });
}

export const db = (globalForPrisma.prisma ??= createClient());

export function isNotFoundError(error: unknown) {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "P2025");
}

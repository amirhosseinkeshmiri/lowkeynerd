import "server-only";
import { Role } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth/session";

export async function getApiAdmin() {
  const user = await getCurrentUser();
  if (!user) return { error: "Authentication required.", status: 401 as const };
  if (user.role !== Role.admin) return { error: "Admin access required.", status: 403 as const };
  return { user };
}

import Link from "next/link";
import type { Metadata } from "next";
import { Role } from "@/generated/prisma/client";
import { LogoutButton } from "@/components/auth/logout-button";
import { requireRole } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await requireRole(Role.admin);

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4 text-xs">
        <Link className="text-paper transition-colors hover:text-muted" href="/admin">
          lowkeynerd<span className="text-muted"> / admin</span>
        </Link>
        <div className="flex items-center gap-4">
          <span className="hidden text-[#555] sm:inline">{user.email}</span>
          <Link className="text-muted hover:text-paper" href="/">site</Link>
          <LogoutButton />
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

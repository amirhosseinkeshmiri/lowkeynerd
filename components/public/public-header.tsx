import Link from "next/link";
import type { CurrentUser } from "@/lib/auth/session";
import { LogoutButton } from "@/components/auth/logout-button";

export function PublicHeader({ user }: { user: CurrentUser | null }) {
  return (
    <header className="flex flex-col gap-4 border-b border-line py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center justify-between gap-5">
        <Link className="font-medium text-paper hover:text-muted" href="/">lowkeynerd</Link>
        <span className="text-[#78a878]"><span aria-hidden="true">●</span> online</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 sm:justify-end">
        <nav aria-label="Primary navigation" className="flex items-center gap-4 text-muted">
          <Link className="hover:text-paper" href="/#feed">Feed</Link>
          <Link className="hover:text-paper" href="/?type=project#feed">Projects</Link>
          <Link className="hover:text-paper" href="/?type=resume#feed">Resume</Link>
          <Link className="hover:text-paper" href="/chat">Chat</Link>
        </nav>
        <span aria-hidden="true" className="hidden text-line sm:inline">|</span>
        {user ? (
          <span className="flex items-center gap-3">
            <span className="max-w-36 truncate border border-line px-2 py-1 text-[#666]" title={user.email}>{user.email}</span>
            {user.role === "admin" ? <Link className="text-muted hover:text-paper" href="/admin">admin</Link> : null}
            <LogoutButton />
          </span>
        ) : (
          <Link className="text-muted hover:text-paper" href="/login">login →</Link>
        )}
      </div>
    </header>
  );
}

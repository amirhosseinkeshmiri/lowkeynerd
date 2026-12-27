"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <button
      className="text-muted hover:text-paper disabled:text-[#444]"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const response = await fetch("/api/auth/logout", { method: "POST" });
          if (response.ok) {
            router.replace("/login");
            router.refresh();
          }
        } catch {
          // Network failure: re-enable button so the user can retry.
        } finally {
          setBusy(false);
        }
      }}
      type="button"
    >
      {busy ? "leaving…" : "logout"}
    </button>
  );
}

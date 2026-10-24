"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = { id: string; published: boolean; title: string };

export function PostActions({ id, published, title }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<"publish" | "delete" | null>(null);
  const [error, setError] = useState("");

  async function act(kind: "publish" | "delete") {
    if (kind === "delete" && !window.confirm(`Delete “${title}”? This cannot be undone.`)) return;
    setBusy(kind);
    setError("");

    const response = await fetch(
      kind === "publish" ? `/api/admin/posts/${id}/publish` : `/api/admin/posts/${id}`,
      { method: kind === "publish" ? "PATCH" : "DELETE" },
    ).catch(() => null);

    if (!response?.ok) {
      const body = response ? await response.json().catch(() => null) as { error?: string } | null : null;
      setError(body?.error ?? "Request failed.");
    } else {
      router.refresh();
    }
    setBusy(null);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
        <Link className="text-muted hover:text-paper" href={`/admin/posts/${id}/edit`}>edit</Link>
        <button className="text-muted hover:text-paper disabled:text-[#444]" disabled={busy !== null} onClick={() => act("publish")} type="button">
          {busy === "publish" ? "working…" : published ? "unpublish" : "publish"}
        </button>
        <button className="text-[#8d5f5f] hover:text-[#c77777] disabled:text-[#444]" disabled={busy !== null} onClick={() => act("delete")} type="button">
          {busy === "delete" ? "deleting…" : "delete"}
        </button>
      </div>
      {error ? <p className="mt-2 text-[10px] text-[#c77777]" role="status">{error}</p> : null}
    </div>
  );
}

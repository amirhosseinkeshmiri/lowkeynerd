"use client";

import Link from "next/link";
import { FormEvent, KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import type { PublicChatMessage } from "@/lib/chat/messages";

type Viewer = { id: string; alias: string; isAdmin: boolean } | null;
type ConnectionStatus = "connected" | "reconnecting" | "disconnected";

function mergeMessages(current: PublicChatMessage[], incoming: PublicChatMessage[]) {
  const byId = new Map(current.map((message) => [message.id, message]));
  let changed = false;
  for (const message of incoming) {
    const prev = byId.get(message.id);
    if (
      !prev ||
      prev.content !== message.content ||
      prev.isDeleted !== message.isDeleted ||
      prev.alias !== message.alias ||
      prev.isAdmin !== message.isAdmin ||
      prev.createdAt !== message.createdAt
    ) {
      byId.set(message.id, message);
      changed = true;
    }
  }
  if (!changed) return current;
  return [...byId.values()]
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id))
    .slice(-200);
}

function newestCursor(messages: PublicChatMessage[]) {
  return messages.reduce((latest, message) => message.createdAt > latest ? message.createdAt : latest, "");
}

export function ChatRoom({ initialMessages, viewer }: { initialMessages: PublicChatMessage[]; viewer: Viewer }) {
  const [messages, setMessages] = useState(initialMessages);
  const [connection, setConnection] = useState<ConnectionStatus>("reconnecting");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [following, setFollowing] = useState(true);
  const viewportRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const cursorRef = useRef(newestCursor(initialMessages));
  const followingRef = useRef(true);

  const applyMessages = useCallback((incoming: PublicChatMessage[]) => {
    if (!incoming.length) return;
    const incomingCursor = newestCursor(incoming);
    if (incomingCursor > cursorRef.current) cursorRef.current = incomingCursor;
    setMessages((current) => mergeMessages(current, incoming));
  }, []);

  function scrollToLatest() {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
    followingRef.current = true;
    setFollowing(true);
  }

  useEffect(() => {
    const viewport = viewportRef.current;
    if (viewport) viewport.scrollTop = viewport.scrollHeight;
  }, []);

  useEffect(() => {
    if (!followingRef.current) return;
    const frame = requestAnimationFrame(() => {
      const viewport = viewportRef.current;
      if (viewport) viewport.scrollTop = viewport.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [messages]);

  useEffect(() => {
    let stopped = false;
    let polling = false;
    let pollCount = 0;
    const source = new EventSource("/api/chat/stream");

    source.onopen = () => setConnection("connected");
    source.onerror = () => setConnection(navigator.onLine ? "reconnecting" : "disconnected");
    source.addEventListener("ready", () => setConnection("connected"));
    source.addEventListener("chat", (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent<string>).data) as { message?: PublicChatMessage };
        if (payload.message) applyMessages([payload.message]);
      } catch {
        // A malformed event is ignored; cursor polling repairs missed state.
      }
    });

    async function poll() {
      if (polling || stopped || document.hidden) return;
      polling = true;
      pollCount += 1;
      const fullSync = pollCount % 12 === 0 || !cursorRef.current;
      const query = fullSync ? "" : `?after=${encodeURIComponent(cursorRef.current)}`;
      try {
        const response = await fetch(`/api/chat/messages${query}`, { cache: "no-store" });
        if (response.ok) {
          const body = await response.json().catch(() => null) as { messages?: PublicChatMessage[] } | null;
          if (body?.messages) applyMessages(body.messages);
          if (source.readyState === EventSource.OPEN) setConnection("connected");
        }
      } catch {
        setConnection(navigator.onLine ? "reconnecting" : "disconnected");
      } finally {
        polling = false;
      }
    }

    const onOffline = () => setConnection("disconnected");
    const onOnline = () => setConnection("reconnecting");
    const onVisibilityChange = () => {
      if (!document.hidden) void poll();
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisibilityChange);
    void poll();
    const interval = window.setInterval(poll, 5_000);

    return () => {
      stopped = true;
      source.close();
      window.clearInterval(interval);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [applyMessages]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!viewer || busy || !content.trim()) return;
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const body = await response.json().catch(() => null) as { error?: string; message?: PublicChatMessage } | null;
      if (!response.ok || !body?.message) throw new Error(body?.error ?? "Unable to send message.");
      applyMessages([body.message]);
      setContent("");
      followingRef.current = true;
      setFollowing(true);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Unable to send message.");
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  async function removeMessage(id: string) {
    setError("");
    const response = await fetch(`/api/chat/messages/${id}`, { method: "DELETE" }).catch(() => null);
    const body = response ? await response.json().catch(() => null) as { error?: string; message?: PublicChatMessage } | null : null;
    if (!response?.ok || !body?.message) {
      setError(body?.error ?? "Unable to remove message.");
      return;
    }
    applyMessages([body.message]);
  }

  return (
    <div className="border border-line bg-ink">
      <div className="flex items-center justify-between border-b border-line px-3 py-2 text-[10px]">
        <span className="text-[#555]">irc://lowkeynerd/#main</span>
        <span className={connection === "connected" ? "text-[#78a878]" : connection === "reconnecting" ? "text-[#a38b62]" : "text-[#a36161]"}>
          ● {connection}
        </span>
      </div>

      <div
        aria-live="polite"
        aria-relevant="additions text"
        className="h-[min(62vh,620px)] min-h-80 overflow-y-auto px-3 py-4 text-xs leading-6 sm:px-4 sm:text-sm"
        onScroll={(event) => {
          const element = event.currentTarget;
          const atBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 64;
          followingRef.current = atBottom;
          setFollowing(atBottom);
        }}
        ref={viewportRef}
        role="log"
      >
        {messages.length === 0 ? <p className="text-[#444]">[system] no messages yet. start the signal.</p> : null}
        {messages.map((message) => {
          const canDelete = Boolean(viewer && (viewer.isAdmin || viewer.id === message.authorId) && !message.isDeleted);
          return (
            <div className="group grid grid-cols-[46px_minmax(0,1fr)_auto] gap-x-2" key={message.id}>
              <time className="text-[#444]" dateTime={message.createdAt} title={message.createdAt}>[{message.createdAt.slice(11, 16)}]</time>
              <p className="min-w-0 whitespace-pre-wrap break-words">
                {message.isDeleted ? (
                  <span className="italic text-[#555]">[message removed]</span>
                ) : (
                  <><span className={message.isAdmin ? "text-[#78a878]" : "text-[#777]"}>{message.isAdmin ? "[#]" : "[$]"} &lt;{message.isAdmin ? "@" : ""}{message.alias}&gt;</span>{" "}<span className="text-[#bbb]">{message.content}</span></>
                )}
              </p>
              {canDelete ? (
                <button aria-label={`Remove message from ${message.alias}`} className="px-1 text-[#614747] opacity-70 hover:text-[#c77777] focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100" onClick={() => removeMessage(message.id)} title="soft delete" type="button">[x]</button>
              ) : <span />}
            </div>
          );
        })}
      </div>

      {!following ? (
        <button className="block w-full border-t border-line py-1.5 text-[10px] text-muted hover:text-paper" onClick={scrollToLatest} type="button">new messages ↓</button>
      ) : null}

      <div className="border-t border-line p-3 sm:p-4">
        {viewer ? (
          <form className="flex items-end gap-2" onSubmit={send}>
            <label className="flex min-w-0 flex-1 items-start gap-2" htmlFor="chat-message">
              <span className="shrink-0 pt-2.5 text-xs text-[#78a878]">{viewer.alias}@lowkeynerd:~$</span>
              <textarea
                aria-describedby="chat-help chat-error"
                autoComplete="off"
                className="max-h-32 min-h-10 min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-2 text-sm text-paper outline-none placeholder:text-[#3d3d3d]"
                disabled={busy}
                id="chat-message"
                maxLength={500}
                onChange={(event) => setContent(event.target.value)}
                onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="type a message"
                ref={inputRef}
                rows={1}
                value={content}
              />
            </label>
            <button className="border border-line px-3 py-2 text-xs text-muted hover:border-paper hover:text-paper disabled:text-[#444]" disabled={busy || !content.trim()} type="submit">send</button>
          </form>
        ) : (
          <Link className="text-xs text-muted hover:text-paper" href="/login?redirect=/chat">[Log in with email to send a message]</Link>
        )}
        <div className="mt-2 flex items-center justify-between gap-4 text-[10px] text-[#444]">
          <p id="chat-help">Enter sends · Shift+Enter adds a line · UTC timestamps</p>
          {viewer ? <span>{content.length}/500</span> : null}
        </div>
        <p aria-live="polite" className="mt-1 min-h-4 text-[10px] text-[#c77777]" id="chat-error" role="status">{error}</p>
      </div>
    </div>
  );
}

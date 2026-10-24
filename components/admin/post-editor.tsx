"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { MarkdownPreview } from "@/components/admin/markdown-preview";

type PostTypeValue = "post" | "project" | "resume";
type EditorView = "write" | "preview" | "split";

type EditablePost = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  type: PostTypeValue;
  tags: string[];
  published: boolean;
  pinned: boolean;
};

const emptyPost: Omit<EditablePost, "id"> = {
  title: "",
  slug: "",
  summary: "",
  content: "",
  type: "post",
  tags: [],
  published: false,
  pinned: false,
};

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200);
}

export function PostEditor({ initialPost }: { initialPost?: EditablePost }) {
  const router = useRouter();
  const [post, setPost] = useState(initialPost ?? emptyPost);
  const [tags, setTags] = useState(initialPost?.tags.join(", ") ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialPost));
  const [view, setView] = useState<EditorView>("split");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const editing = Boolean(initialPost);

  function update<K extends keyof typeof post>(key: K, value: (typeof post)[K]) {
    setPost((current) => ({ ...current, [key]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    const payload = {
      ...post,
      tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
    };
    const response = await fetch(initialPost ? `/api/admin/posts/${initialPost.id}` : "/api/admin/posts", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => null);

    if (!response) {
      setMessage("Network error. The post was not saved.");
      setBusy(false);
      return;
    }
    const body = await response.json().catch(() => null) as { error?: string; post?: { id: string } } | null;
    if (!response.ok || !body?.post) {
      setMessage(body?.error ?? "Unable to save post.");
      setBusy(false);
      return;
    }

    if (!editing) {
      router.replace(`/admin/posts/${body.post.id}/edit`);
    } else {
      setMessage("Saved.");
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <section className="py-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <Link className="text-xs text-[#555] hover:text-paper" href="/admin">← ~/content</Link>
          <h1 className="mt-3 text-xl font-medium text-paper">{editing ? "Edit post" : "New post"}</h1>
        </div>
        <div aria-label="Editor view" className="flex border border-line text-xs" role="group">
          {(["write", "preview", "split"] as const).map((option) => (
            <button
              aria-pressed={view === option}
              className={`border-r border-line px-3 py-2 last:border-r-0 ${view === option ? "bg-paper text-ink" : "text-muted hover:text-paper"}`}
              key={option}
              onClick={() => setView(option)}
              type="button"
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <form className="mt-8" onSubmit={save}>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="title" required>
            <input
              autoFocus
              className="terminal-input"
              maxLength={200}
              onChange={(event) => {
                const title = event.target.value;
                setPost((current) => ({ ...current, title, slug: slugTouched ? current.slug : slugify(title) }));
              }}
              required
              value={post.title}
            />
          </Field>
          <Field label="slug" required>
            <input
              className="terminal-input"
              maxLength={200}
              onChange={(event) => { setSlugTouched(true); update("slug", event.target.value.toLowerCase()); }}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              required
              value={post.slug}
            />
          </Field>
          <Field label="type">
            <select className="terminal-input" onChange={(event) => update("type", event.target.value as PostTypeValue)} value={post.type}>
              <option value="post">post</option>
              <option value="project">project</option>
              <option value="resume">resume</option>
            </select>
          </Field>
          <Field hint="comma separated" label="tags">
            <input className="terminal-input" maxLength={1000} onChange={(event) => setTags(event.target.value)} placeholder="nextjs, linux, notes" value={tags} />
          </Field>
          <div className="md:col-span-2">
            <Field hint={`${post.summary?.length ?? 0}/500`} label="summary">
              <textarea className="terminal-input min-h-20 resize-y" maxLength={500} onChange={(event) => update("summary", event.target.value)} value={post.summary ?? ""} />
            </Field>
          </div>
        </div>

        <div className={`mt-6 grid gap-4 ${view === "split" ? "lg:grid-cols-2" : "grid-cols-1"}`}>
          {view !== "preview" ? (
            <Field hint="Markdown · max 1 MB" label="content">
              <textarea
                className="terminal-input min-h-[520px] resize-y font-mono text-sm leading-6"
                onChange={(event) => update("content", event.target.value)}
                placeholder="# Start typing…"
                spellCheck
                value={post.content}
              />
            </Field>
          ) : null}
          {view !== "write" ? (
            <div>
              <p className="mb-2 text-xs text-muted">preview</p>
              <div className="min-h-[520px] border border-line bg-ink px-5 py-4 sm:px-7 sm:py-6">
                <MarkdownPreview content={post.content} />
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-5 border-t border-line pt-5">
          <div className="flex flex-wrap gap-6 text-xs text-muted">
            <label className="flex cursor-pointer items-center gap-2">
              <input checked={post.published} className="accent-[#ededed]" onChange={(event) => update("published", event.target.checked)} type="checkbox" />
              published
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input checked={post.pinned} className="accent-[#ededed]" onChange={(event) => update("pinned", event.target.checked)} type="checkbox" />
              pinned
            </label>
          </div>
          <div className="flex min-w-56 items-center justify-end gap-4">
            <p aria-live="polite" className={`text-xs ${message === "Saved." ? "text-[#8ea98e]" : "text-[#c77777]"}`} role="status">{message}</p>
            <button className="border border-paper bg-paper px-5 py-2.5 text-xs text-ink hover:bg-ink hover:text-paper disabled:border-line disabled:bg-line disabled:text-muted" disabled={busy} type="submit">
              {busy ? "saving…" : editing ? "save changes" : "create post"}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}

function Field({ children, hint, label, required }: { children: React.ReactNode; hint?: string; label: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between text-xs text-muted">
        <span>{label}{required ? <span aria-hidden="true" className="text-[#c77777]"> *</span> : null}</span>
        {hint ? <span className="text-[10px] text-[#555]">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

import Link from "next/link";
import { PostType } from "@/generated/prisma/client";
import { db } from "@/lib/db";

type PageProps = { searchParams: Promise<{ type?: string | string[] }> };

const filters = [
  { label: "All", value: undefined },
  { label: "Projects", value: "project" },
  { label: "Resume", value: "resume" },
  { label: "Posts", value: "post" },
] as const;

const typeLabels: Record<PostType, string> = {
  post: "BLOG",
  project: "PROJECT",
  resume: "RESUME",
};

export default async function HomePage({ searchParams }: PageProps) {
  const rawType = (await searchParams).type;
  const selected = typeof rawType === "string" && Object.values(PostType).includes(rawType as PostType)
    ? rawType as PostType
    : undefined;

  const posts = await db.post.findMany({
    where: { published: true, ...(selected ? { type: selected } : {}) },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      summary: true,
      type: true,
      tags: true,
      pinned: true,
      createdAt: true,
    },
  });

  return (
    <>
      <section className="border-b border-line py-16 sm:py-24">
        <p className="text-xs text-[#555]">~/whoami</p>
        <h1 className="mt-5 max-w-3xl text-3xl font-medium leading-tight tracking-[-0.045em] text-paper sm:text-5xl">
          I build quiet software for noisy problems.
        </h1>
        <p className="mt-6 max-w-2xl text-sm leading-7 text-muted sm:text-base">
          Developer focused on dependable web systems, useful automation, and interfaces that stay out of the way. Working mostly with TypeScript, Node.js, PostgreSQL, Linux, and whatever solves the problem cleanly.
        </p>
        <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs">
          <a className="text-muted hover:text-paper" href="https://github.com/lowkeynerd" rel="noreferrer" target="_blank">github ↗</a>
          <a className="text-muted hover:text-paper" href="https://x.com/lowkeynerd" rel="noreferrer" target="_blank">x ↗</a>
          <a className="text-muted hover:text-paper" href="mailto:hello@lowkeynerd.dev">email ↗</a>
        </div>
      </section>

      <section className="py-10" id="feed">
        <div className="flex flex-col gap-5 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs text-[#555]">~/feed</p>
            <h2 className="mt-2 text-lg font-medium text-paper">Selected output</h2>
          </div>
          <nav aria-label="Filter feed" className="flex flex-wrap gap-1">
            {filters.map((filter) => {
              const active = selected === filter.value;
              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={`border px-3 py-2 text-xs transition-colors ${active ? "border-paper bg-paper text-ink" : "border-line text-muted hover:border-muted hover:text-paper"}`}
                  href={filter.value ? `/?type=${filter.value}#feed` : "/#feed"}
                  key={filter.label}
                >
                  {filter.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div aria-live="polite">
          {posts.length === 0 ? (
            <p className="border-b border-line py-16 text-center text-sm text-[#555]">No published entries in this channel.</p>
          ) : posts.map((post) => (
            <Link
              className="group grid gap-3 border-b border-line px-2 py-6 transition-colors hover:bg-paper hover:text-ink focus-visible:bg-paper focus-visible:text-ink sm:grid-cols-[100px_110px_1fr] sm:gap-5"
              href={`/posts/${post.slug}`}
              key={post.id}
            >
              <time className="text-xs text-[#555] group-hover:text-[#444] group-focus-visible:text-[#444]" dateTime={post.createdAt.toISOString()}>
                {post.createdAt.toISOString().slice(0, 10)}
              </time>
              <span className="text-xs text-muted group-hover:text-ink group-focus-visible:text-ink">[{typeLabels[post.type]}]</span>
              <span className="min-w-0">
                <span className="flex items-start gap-2 text-sm font-medium text-paper group-hover:text-ink group-focus-visible:text-ink sm:text-base">
                  {post.pinned ? <span aria-label="Pinned" className="text-[#7aa77a]">*</span> : null}
                  <span>{post.title}</span>
                </span>
                {post.summary ? <span className="mt-2 block max-w-2xl text-sm leading-6 text-muted group-hover:text-[#333] group-focus-visible:text-[#333]">{post.summary}</span> : null}
                {post.tags.length ? <span className="mt-3 flex flex-wrap gap-2 text-[10px] text-[#555] group-hover:text-[#444] group-focus-visible:text-[#444]">{post.tags.map((tag) => <span key={tag}>#{tag}</span>)}</span> : null}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

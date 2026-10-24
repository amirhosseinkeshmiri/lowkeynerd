import Link from "next/link";
import { Role } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { PostActions } from "@/components/admin/post-actions";
import { requireRole } from "@/lib/auth/session";

export default async function AdminDashboardPage() {
  await requireRole(Role.admin);
  const posts = await db.post.findMany({
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      type: true,
      published: true,
      pinned: true,
      updatedAt: true,
    },
  });

  return (
    <section className="py-8">
      <div className="flex items-end justify-between gap-6">
        <div>
          <p className="text-xs text-[#555]">~/content</p>
          <h1 className="mt-2 text-xl font-medium text-paper">Posts</h1>
          <p className="mt-2 text-xs text-muted">{posts.length} total · {posts.filter((post) => post.published).length} published</p>
        </div>
        <Link className="border border-paper bg-paper px-3 py-2 text-xs text-ink hover:bg-ink hover:text-paper" href="/admin/posts/new">
          + new post
        </Link>
      </div>

      <div className="mt-8 border-y border-line">
        <div className="hidden grid-cols-[88px_90px_1fr_120px_220px] gap-3 border-b border-line px-3 py-2 text-[10px] uppercase tracking-wider text-[#555] md:grid">
          <span>status</span><span>type</span><span>title</span><span>updated</span><span>actions</span>
        </div>
        {posts.length === 0 ? (
          <div className="px-3 py-16 text-center text-sm text-[#555]">No posts yet. The cursor is waiting.</div>
        ) : posts.map((post) => (
          <article className="grid gap-3 border-b border-line px-3 py-4 last:border-b-0 md:grid-cols-[88px_90px_1fr_120px_220px] md:items-center" key={post.id}>
            <span className={post.published ? "text-xs text-[#8ea98e]" : "text-xs text-[#9c8b68]"}>
              [{post.published ? "PUB" : "DRAFT"}]
            </span>
            <span className="text-xs text-muted">{post.type}</span>
            <div className="min-w-0">
              <p className="truncate text-sm text-paper">{post.pinned ? "* " : ""}{post.title}</p>
              <p className="mt-1 truncate text-[10px] text-[#555]">/{post.slug}</p>
            </div>
            <time className="text-xs text-[#555]" dateTime={post.updatedAt.toISOString()}>
              {post.updatedAt.toISOString().slice(0, 10)}
            </time>
            <PostActions id={post.id} published={post.published} title={post.title} />
          </article>
        ))}
      </div>
    </section>
  );
}

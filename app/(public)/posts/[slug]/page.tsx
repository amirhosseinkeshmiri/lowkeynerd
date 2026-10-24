import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostMarkdown } from "@/components/public/post-markdown";
import { estimateReadingMinutes, getPublishedPost } from "@/lib/posts/queries";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Not found" };
  return {
    title: post.title,
    description: post.summary ?? undefined,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary ?? undefined,
      publishedTime: post.createdAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      tags: post.tags,
    },
  };
}

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const minutes = estimateReadingMinutes(post.content);

  return (
    <article className="mx-auto w-full max-w-3xl py-10 sm:py-16">
      <Link className="text-xs text-muted hover:text-paper" href="/#feed">&lt; back</Link>
      <header className="mt-10 border-b border-line pb-8">
        <p className="text-xs uppercase text-[#6f8f6f]">[{post.type === "post" ? "blog" : post.type}]</p>
        <h1 className="mt-4 text-3xl font-medium leading-tight tracking-[-0.04em] text-paper sm:text-5xl">{post.title}</h1>
        {post.summary ? <p className="mt-5 max-w-2xl text-sm leading-7 text-muted sm:text-base">{post.summary}</p> : null}
        <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-[#555]">
          <time dateTime={post.createdAt.toISOString()}>{post.createdAt.toISOString().slice(0, 10)}</time>
          <span aria-hidden="true">·</span>
          <span>{minutes} min read</span>
          {post.tags.length ? <><span aria-hidden="true">·</span><span className="flex flex-wrap gap-2">{post.tags.map((tag) => <span key={tag}>#{tag}</span>)}</span></> : null}
        </div>
      </header>
      <div className="pt-8 sm:pt-12">
        <PostMarkdown content={post.content} />
      </div>
    </article>
  );
}

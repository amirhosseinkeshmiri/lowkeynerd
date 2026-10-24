import { notFound } from "next/navigation";
import { Role } from "@/generated/prisma/client";
import { PostEditor } from "@/components/admin/post-editor";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

type PageProps = { params: Promise<{ id: string }> };

export default async function EditPostPage({ params }: PageProps) {
  await requireRole(Role.admin);
  const { id } = await params;
  const post = await db.post.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      summary: true,
      content: true,
      type: true,
      tags: true,
      published: true,
      pinned: true,
    },
  });
  if (!post) notFound();
  return <PostEditor initialPost={post} />;
}

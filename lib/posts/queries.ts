import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

export const getPublishedPost = cache(async (slug: string) => {
  return db.post.findFirst({
    where: { slug, published: true },
    select: {
      id: true,
      title: true,
      slug: true,
      summary: true,
      content: true,
      type: true,
      tags: true,
      createdAt: true,
      updatedAt: true,
    },
  });
});

export function estimateReadingMinutes(content: string) {
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

import { PostType } from "@/generated/prisma/client";

export type PostInput = {
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  type: PostType;
  tags: string[];
  published: boolean;
  pinned: boolean;
};

export type ValidationResult =
  | { ok: true; data: PostInput }
  | { ok: false; error: string };

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const postTypes = new Set(Object.values(PostType));

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200);
}

export function validatePostInput(value: unknown): ValidationResult {
  if (!value || typeof value !== "object") return { ok: false, error: "Invalid request body." };
  const body = value as Record<string, unknown>;

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const summaryValue = typeof body.summary === "string" ? body.summary.trim() : "";
  const content = typeof body.content === "string" ? body.content : "";
  const type = body.type;
  const published = body.published;
  const pinned = body.pinned;

  if (!title || title.length > 200) return { ok: false, error: "Title must be between 1 and 200 characters." };
  if (!slugPattern.test(slug) || slug.length > 200) return { ok: false, error: "Slug must contain only lowercase letters, numbers, and hyphens." };
  if (summaryValue.length > 500) return { ok: false, error: "Summary cannot exceed 500 characters." };
  if (content.length > 1_000_000) return { ok: false, error: "Content cannot exceed 1 MB." };
  if (typeof type !== "string" || !postTypes.has(type as PostType)) return { ok: false, error: "Invalid post type." };
  if (typeof published !== "boolean" || typeof pinned !== "boolean") return { ok: false, error: "Invalid post state." };
  if (!Array.isArray(body.tags) || body.tags.some((tag) => typeof tag !== "string")) {
    return { ok: false, error: "Tags must be an array of strings." };
  }

  const tags = [...new Set((body.tags as string[]).map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
  if (tags.length > 20 || tags.some((tag) => tag.length > 50)) {
    return { ok: false, error: "Use at most 20 tags, with 50 characters or fewer per tag." };
  }

  return {
    ok: true,
    data: {
      title,
      slug,
      summary: summaryValue || null,
      content,
      type: type as PostType,
      tags,
      published,
      pinned,
    },
  };
}

export function isUniqueConstraintError(error: unknown) {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "P2002");
}

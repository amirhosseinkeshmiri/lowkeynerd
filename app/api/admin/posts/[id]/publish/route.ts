import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getApiAdmin } from "@/lib/auth/api";
import { isSameOrigin } from "@/lib/auth/request";
import { db, isNotFoundError } from "@/lib/db";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await getApiAdmin();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const { id } = await context.params;

  try {
    const existing = await db.post.findUnique({ where: { id }, select: { published: true } });
    if (!existing) return NextResponse.json({ error: "Post not found." }, { status: 404 });

    const post = await db.post.update({
      where: { id },
      data: { published: !existing.published },
      select: { id: true, published: true, slug: true },
    });
    revalidatePath("/");
    revalidatePath(`/posts/${post.slug}`);
    revalidatePath("/admin");
    return NextResponse.json({ post: { id: post.id, published: post.published } });
  } catch (error) {
    if (isNotFoundError(error)) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }
    console.error(`[admin/posts/${id}/publish] Unable to toggle post`, error);
    return NextResponse.json({ error: "Unable to change publish state." }, { status: 500 });
  }
}

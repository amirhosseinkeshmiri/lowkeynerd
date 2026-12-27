import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getApiAdmin } from "@/lib/auth/api";
import { isSameOrigin } from "@/lib/auth/request";
import { db, isNotFoundError } from "@/lib/db";
import { isUniqueConstraintError, validatePostInput } from "@/lib/posts/validation";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, context: RouteContext) {
  const auth = await getApiAdmin();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });

  const input = validatePostInput(await request.json().catch(() => null));
  if (!input.ok) return NextResponse.json({ error: input.error }, { status: 400 });
  const { id } = await context.params;

  try {
    const existing = await db.post.findUnique({ where: { id }, select: { id: true, slug: true } });
    if (!existing) return NextResponse.json({ error: "Post not found." }, { status: 404 });

    const post = await db.post.update({ where: { id }, data: input.data });
    revalidatePath("/");
    revalidatePath(`/posts/${post.slug}`);
    if (existing.slug !== post.slug) revalidatePath(`/posts/${existing.slug}`);
    revalidatePath("/admin");
    revalidatePath(`/admin/posts/${id}/edit`);
    return NextResponse.json({ post });
  } catch (error) {
    if (isNotFoundError(error)) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }
    if (isUniqueConstraintError(error)) {
      return NextResponse.json({ error: "That slug is already in use." }, { status: 409 });
    }
    console.error(`[admin/posts/${id}] Unable to update post`, error);
    return NextResponse.json({ error: "Unable to update post." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await getApiAdmin();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const { id } = await context.params;

  try {
    const deleted = await db.post.delete({ where: { id }, select: { slug: true } });
    revalidatePath("/");
    revalidatePath(`/posts/${deleted.slug}`);
    revalidatePath("/admin");
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isNotFoundError(error)) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }
    console.error(`[admin/posts/${id}] Unable to delete post`, error);
    return NextResponse.json({ error: "Unable to delete post." }, { status: 500 });
  }
}

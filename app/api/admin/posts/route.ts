import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getApiAdmin } from "@/lib/auth/api";
import { isSameOrigin } from "@/lib/auth/request";
import { db } from "@/lib/db";
import { isUniqueConstraintError, validatePostInput } from "@/lib/posts/validation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const auth = await getApiAdmin();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });

  const input = validatePostInput(await request.json().catch(() => null));
  if (!input.ok) return NextResponse.json({ error: input.error }, { status: 400 });

  try {
    const post = await db.post.create({ data: { ...input.data, authorId: auth.user.id } });
    revalidatePath("/");
    revalidatePath(`/posts/${post.slug}`);
    revalidatePath("/admin");
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json({ error: "That slug is already in use." }, { status: 409 });
    }
    console.error("[admin/posts] Unable to create post", error);
    return NextResponse.json({ error: "Unable to create post." }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isSameOrigin } from "@/lib/auth/request";
import { db } from "@/lib/db";
import { chatAuthorSelect, sanitizeChatContent, toPublicChatMessage } from "@/lib/chat/messages";
import { publishChatEvent } from "@/lib/chat/bus";
import { env } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

class ChatRateLimitError extends Error {
  constructor(readonly retryAfterMs: number) {
    super("Chat rate limit exceeded.");
  }
}

export async function GET(request: NextRequest) {
  const afterValue = request.nextUrl.searchParams.get("after");
  const after = afterValue ? new Date(afterValue) : null;
  if (after && Number.isNaN(after.getTime())) {
    return NextResponse.json({ error: "Invalid message cursor." }, { status: 400 });
  }

  try {
    const records = await db.chatMessage.findMany({
      where: after ? { createdAt: { gte: after } } : undefined,
      orderBy: { createdAt: after ? "asc" : "desc" },
      take: 100,
      include: chatAuthorSelect,
    });
    if (!after) records.reverse();

    return NextResponse.json({ messages: records.map(toPublicChatMessage) }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[chat] Unable to load messages", error);
    return NextResponse.json({ error: "Chat history is temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });

  const body = await request.json().catch(() => null);
  const input = sanitizeChatContent(body?.content);
  if ("error" in input) return NextResponse.json({ error: input.error }, { status: 400 });

  try {
    const record = await db.$transaction(async (tx) => {
      // Serialize sends by user across every Node instance sharing PostgreSQL.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;

      const latest = await tx.chatMessage.findFirst({
        where: { authorId: user.id },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });
      const elapsed = latest ? Date.now() - latest.createdAt.getTime() : Number.POSITIVE_INFINITY;
      if (elapsed < env.chatRateLimitMs) throw new ChatRateLimitError(env.chatRateLimitMs - elapsed);

      return tx.chatMessage.create({
        data: { authorId: user.id, content: input.content },
        include: chatAuthorSelect,
      });
    });

    const message = toPublicChatMessage(record);
    publishChatEvent({ type: "message", message });
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    if (error instanceof ChatRateLimitError) {
      return NextResponse.json(
        { error: "Slow down before sending another message.", retryAfterMs: error.retryAfterMs },
        { status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil(error.retryAfterMs / 1000))) } },
      );
    }
    console.error("[chat] Unable to create message", error);
    return NextResponse.json({ error: "Unable to send message." }, { status: 500 });
  }
}

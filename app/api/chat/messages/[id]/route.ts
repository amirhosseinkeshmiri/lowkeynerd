import { NextRequest, NextResponse } from "next/server";
import { Role } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import { isSameOrigin } from "@/lib/auth/request";
import { db, isNotFoundError } from "@/lib/db";
import { chatAuthorSelect, toPublicChatMessage } from "@/lib/chat/messages";
import { publishChatEvent } from "@/lib/chat/bus";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const { id } = await context.params;

  try {
    const existing = await db.chatMessage.findUnique({ where: { id }, select: { authorId: true } });
    if (!existing) return NextResponse.json({ error: "Message not found." }, { status: 404 });
    if (user.role !== Role.admin && existing.authorId !== user.id) {
      return NextResponse.json({ error: "You cannot remove this message." }, { status: 403 });
    }

    const record = await db.chatMessage.update({
      where: { id },
      data: { isDeleted: true },
      include: chatAuthorSelect,
    });
    const message = toPublicChatMessage(record);
    publishChatEvent({ type: "message", message });
    return NextResponse.json({ message });
  } catch (error) {
    if (isNotFoundError(error)) {
      return NextResponse.json({ error: "Message not found." }, { status: 404 });
    }
    console.error(`[chat/${id}] Unable to remove message`, error);
    return NextResponse.json({ error: "Unable to remove message." }, { status: 500 });
  }
}

import "server-only";
import type { Role } from "@/generated/prisma/client";

export type PublicChatMessage = {
  id: string;
  content: string;
  authorId: string;
  alias: string;
  isAdmin: boolean;
  isDeleted: boolean;
  createdAt: string;
};

type ChatMessageRecord = {
  id: string;
  content: string;
  authorId: string;
  isDeleted: boolean;
  createdAt: Date;
  author: { email: string; role: Role };
};

export function chatAlias(email: string, userId: string) {
  const localPart = email.split("@", 1)[0] ?? "";
  const alias = localPart.toLowerCase().replace(/[^a-z0-9_-]/g, "_").replace(/_+/g, "_").slice(0, 24);
  return alias || `user_${userId.slice(-6)}`;
}

export function toPublicChatMessage(message: ChatMessageRecord): PublicChatMessage {
  return {
    id: message.id,
    content: message.isDeleted ? "" : message.content,
    authorId: message.authorId,
    alias: chatAlias(message.author.email, message.authorId),
    isAdmin: message.author.role === "admin",
    isDeleted: message.isDeleted,
    createdAt: message.createdAt.toISOString(),
  };
}

export function sanitizeChatContent(value: unknown) {
  if (typeof value !== "string") return { error: "Message must be text." } as const;

  const content = value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[\t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!content) return { error: "Message cannot be empty." } as const;
  if (content.length > 500) return { error: "Message cannot exceed 500 characters." } as const;
  return { content } as const;
}

export const chatAuthorSelect = {
  author: { select: { email: true, role: true } },
} as const;

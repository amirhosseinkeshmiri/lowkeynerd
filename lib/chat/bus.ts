import "server-only";
import { EventEmitter } from "node:events";
import type { PublicChatMessage } from "@/lib/chat/messages";

export type ChatEvent = { type: "message"; message: PublicChatMessage };

const globalForChat = globalThis as unknown as { lowkeynerdChatBus?: EventEmitter };

export const chatBus = globalForChat.lowkeynerdChatBus ?? new EventEmitter();
chatBus.setMaxListeners(0);

if (process.env.NODE_ENV !== "production") globalForChat.lowkeynerdChatBus = chatBus;

export function publishChatEvent(event: ChatEvent) {
  chatBus.emit("chat", event);
}

export function closeAllChatStreams() {
  chatBus.emit("shutdown");
}

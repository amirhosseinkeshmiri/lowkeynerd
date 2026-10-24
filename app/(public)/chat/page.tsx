import type { Metadata } from "next";
import { ChatRoom } from "@/components/chat/chat-room";
import { getCurrentUser } from "@/lib/auth/session";
import { chatAlias, chatAuthorSelect, toPublicChatMessage } from "@/lib/chat/messages";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Chat" };

export default async function ChatPage() {
  const [user, records] = await Promise.all([
    getCurrentUser(),
    db.chatMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: chatAuthorSelect,
    }),
  ]);
  records.reverse();

  return (
    <section className="py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#555]">~/chat</p>
          <h1 className="mt-2 text-xl font-medium text-paper">#lowkeynerd</h1>
        </div>
        <p className="text-[10px] text-[#555]">public read · authenticated write · last 100 lines</p>
      </div>
      <ChatRoom
        initialMessages={records.map(toPublicChatMessage)}
        viewer={user ? { id: user.id, alias: chatAlias(user.email, user.id), isAdmin: user.role === "admin" } : null}
      />
    </section>
  );
}

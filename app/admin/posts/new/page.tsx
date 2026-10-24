import { Role } from "@/generated/prisma/client";
import { PostEditor } from "@/components/admin/post-editor";
import { requireRole } from "@/lib/auth/session";

export default async function NewPostPage() {
  await requireRole(Role.admin);
  return <PostEditor />;
}

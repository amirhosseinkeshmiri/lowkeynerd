import { PublicHeader } from "@/components/public/public-header";
import { getCurrentUser } from "@/lib/auth/session";

export default async function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-5 sm:px-8">
      <PublicHeader user={user} />
      <div className="flex-1">{children}</div>
      <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 text-[10px] text-[#555]">
        <span>© {new Date().getFullYear()} lowkeynerd</span>
        <span>built close to the metal.</span>
      </footer>
    </main>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Login" };

type PageProps = { searchParams: Promise<{ redirect?: string | string[]; next?: string | string[] }> };

function safeRedirect(value: string | string[] | undefined) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export default async function LoginPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const redirectTo = safeRedirect(params.redirect ?? params.next);
  if (await getCurrentUser()) redirect(redirectTo);

  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="w-full max-w-sm" aria-labelledby="login-title">
        <div className="mb-10 flex items-center gap-2 text-xs text-muted">
          <span className="text-paper">lowkeynerd</span>
          <span>/</span>
          <span>auth</span>
        </div>
        <h1 id="login-title" className="text-xl font-medium text-paper">Sign in</h1>
        <p className="mt-2 text-sm leading-6 text-muted">No password. We’ll send a six-digit code to your inbox.</p>
        <LoginForm redirectTo={redirectTo} />
      </section>
    </main>
  );
}

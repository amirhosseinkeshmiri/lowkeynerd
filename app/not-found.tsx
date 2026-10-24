import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-ink px-5 text-center font-mono">
      <div>
        <p className="text-xs text-[#555]">error: 404</p>
        <h1 className="mt-4 text-2xl font-medium text-paper">resource not found<span className="cursor-blink">_</span></h1>
        <p className="mt-4 text-sm text-muted">The path is missing, private, or still a draft.</p>
        <Link className="mt-8 inline-block border border-line px-4 py-2 text-xs text-muted hover:border-paper hover:text-paper" href="/">&lt; return home</Link>
      </div>
    </main>
  );
}

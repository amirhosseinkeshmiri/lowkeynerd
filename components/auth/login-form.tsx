"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Step = "email" | "code";

export function LoginForm({ redirectTo = "/" }: { redirectTo?: string }) {
  const router = useRouter();
  const codeRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/auth/request-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(body?.error ?? "Unable to send code.");
      setStep("code");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to send code.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the six-digit code.");
      return;
    }
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(body?.error ?? "Invalid code.");
      router.replace(redirectTo);
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Invalid code.");
    } finally {
      setBusy(false);
    }
  }

  return step === "email" ? (
    <form className="mt-8 space-y-4" onSubmit={sendCode}>
      <label className="block text-xs text-muted" htmlFor="email">email</label>
      <input
        autoComplete="email"
        autoFocus
        className="terminal-input"
        id="email"
        inputMode="email"
        name="email"
        onChange={(event) => setEmail(event.target.value)}
        placeholder="you@example.com"
        required
        type="email"
        value={email}
      />
      <Status error={error} />
      <button className="terminal-button" disabled={busy} type="submit">{busy ? "sending…" : "send code →"}</button>
    </form>
  ) : (
    <form className="mt-8 space-y-4" onSubmit={verifyCode}>
      <div className="flex items-center justify-between text-xs">
        <label className="text-muted" htmlFor="code">verification code</label>
        <button className="text-muted hover:text-paper" onClick={() => { setStep("email"); setCode(""); setError(""); }} type="button">change email</button>
      </div>
      <input
        ref={codeRef}
        aria-describedby="code-hint"
        autoComplete="one-time-code"
        className="terminal-input text-center text-xl tracking-[0.45em]"
        id="code"
        inputMode="numeric"
        maxLength={6}
        name="code"
        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
        pattern="[0-9]{6}"
        placeholder="000000"
        required
        value={code}
      />
      <p id="code-hint" className="text-xs leading-5 text-[#555]">Sent to {email}. The code expires shortly.</p>
      <Status error={error} />
      <button className="terminal-button" disabled={busy || code.length !== 6} type="submit">{busy ? "verifying…" : "verify →"}</button>
    </form>
  );
}

function Status({ error }: { error: string }) {
  return <p aria-live="polite" className="min-h-5 text-xs text-[#c77777]" role="status">{error}</p>;
}

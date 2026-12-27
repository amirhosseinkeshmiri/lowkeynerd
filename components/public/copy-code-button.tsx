"use client";

import { useEffect, useRef, useState } from "react";

export function CopyCodeButton({ code }: { code: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <button
      className="absolute right-2 top-2 border border-line bg-ink px-2 py-1 text-[10px] text-muted hover:border-muted hover:text-paper"
      onClick={async () => {
        let success = false;
        try {
          await navigator.clipboard.writeText(code);
          success = true;
        } catch {
          const textarea = document.createElement("textarea");
          textarea.value = code;
          textarea.style.position = "fixed";
          textarea.style.opacity = "0";
          document.body.appendChild(textarea);
          try {
            textarea.select();
            success = document.execCommand("copy");
          } catch {
            success = false;
          } finally {
            textarea.remove();
          }
        }

        setState(success ? "copied" : "failed");
        if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
        timeoutRef.current = window.setTimeout(() => {
          timeoutRef.current = null;
          setState("idle");
        }, 1600);
      }}
      type="button"
    >
      {state === "copied" ? "copied" : state === "failed" ? "blocked" : "copy"}
    </button>
  );
}

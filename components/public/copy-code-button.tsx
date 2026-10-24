"use client";

import { useState } from "react";

export function CopyCodeButton({ code }: { code: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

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
          textarea.select();
          success = document.execCommand("copy");
          textarea.remove();
        }

        if (success) {
          setState("copied");
        } else {
          setState("failed");
        }
        window.setTimeout(() => setState("idle"), 1600);
      }}
      type="button"
    >
      {state === "copied" ? "copied" : state === "failed" ? "blocked" : "copy"}
    </button>
  );
}

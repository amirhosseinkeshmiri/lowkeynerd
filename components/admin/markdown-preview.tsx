"use client";

import ReactMarkdown from "react-markdown";

export function MarkdownPreview({ content }: { content: string }) {
  if (!content.trim()) return <p className="text-sm text-[#444]">Nothing to preview yet.</p>;

  return (
    <article className="markdown-preview">
      <ReactMarkdown
        components={{
          a: ({ children, href, ...props }) => {
            const isExternal = typeof href === "string" && /^https?:\/\//i.test(href);
            return (
              <a
                {...props}
                href={href}
                rel={isExternal ? "noreferrer" : undefined}
                target={isExternal ? "_blank" : undefined}
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </article>
  );
}

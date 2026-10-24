"use client";

import ReactMarkdown from "react-markdown";

export function MarkdownPreview({ content }: { content: string }) {
  if (!content.trim()) return <p className="text-sm text-[#444]">Nothing to preview yet.</p>;

  return (
    <article className="markdown-preview">
      <ReactMarkdown
        components={{
          a: ({ children, ...props }) => <a {...props} rel="noreferrer" target="_blank">{children}</a>,
        }}
      >
        {content}
      </ReactMarkdown>
    </article>
  );
}

import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { CopyCodeButton } from "@/components/public/copy-code-button";

type CodeChildProps = { children?: ReactNode; className?: string };

export function PostMarkdown({ content }: { content: string }) {
  return (
    <div className="markdown-preview public-markdown">
      <ReactMarkdown
        skipHtml
        components={{
          a: ({ children, href, title }) => {
            const isExternal = typeof href === "string" && /^https?:\/\//i.test(href);
            return (
              <a
                href={href}
                rel={isExternal ? "noreferrer" : undefined}
                target={isExternal ? "_blank" : undefined}
                title={title}
              >
                {children}
              </a>
            );
          },
          pre: ({ children }) => {
            const child = Children.count(children) === 1 ? Children.only(children) : null;
            if (!isValidElement(child)) return <pre>{children}</pre>;
            const codeChild = child as ReactElement<CodeChildProps>;
            const code = String(codeChild.props.children ?? "").replace(/\n$/, "");
            const language = codeChild.props.className?.replace("language-", "") ?? "text";
            return (
              <div className="code-block">
                <span className="code-language">{language}</span>
                <CopyCodeButton code={code} />
                <pre><code className={codeChild.props.className}>{code}</code></pre>
              </div>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

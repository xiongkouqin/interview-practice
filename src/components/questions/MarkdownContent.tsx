"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import type { Components } from "react-markdown";

interface MarkdownContentProps {
  content: string;
}

export function MarkdownContent({ content }: MarkdownContentProps) {
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none [&_*]:break-words [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:!bg-[#282c34] [&_pre]:!text-[#abb2bf] [&_code]:break-all [&_table]:block [&_table]:overflow-x-auto [&_img]:max-w-full">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

const markdownComponents: Components = {
  code({ className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || "");
    const codeText = extractCodeText(children);

    if (match) {
      return (
        <SyntaxHighlighter
          style={oneDark}
          language={match[1]}
          PreTag="div"
          customStyle={{
            margin: "0.75em 0",
            borderRadius: "0.5rem",
            fontSize: "0.8rem",
          }}
        >
          {codeText}
        </SyntaxHighlighter>
      );
    }

    return (
      <code
        className="bg-muted/50 text-primary px-1 py-0.5 rounded text-[0.85em] font-mono break-all"
        {...props}
      >
        {children}
      </code>
    );
  },
  pre({ children }) {
    return <>{children}</>;
  },
  // Make links safe and styled
  a({ href, children }) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary underline underline-offset-2 break-all"
      >
        {children}
      </a>
    );
  },
  // Fix table overflow
  table({ children }) {
    return (
      <div className="overflow-x-auto my-4">
        <table className="min-w-full border-collapse border border-border text-sm">
          {children}
        </table>
      </div>
    );
  },
  th({ children }) {
    return (
      <th className="border border-border bg-muted px-3 py-2 text-left font-semibold">
        {children}
      </th>
    );
  },
  td({ children }) {
    return <td className="border border-border px-3 py-2">{children}</td>;
  },
  // Better blockquote styling
  blockquote({ children }) {
    return (
      <blockquote className="border-l-4 border-primary/30 pl-4 my-3 italic text-muted-foreground">
        {children}
      </blockquote>
    );
  },
};

// Helper to extract plain text from React children for code blocks
function extractCodeText(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) {
    return children.map((c) => (typeof c === "string" ? c : "")).join("");
  }
  return String(children || "");
}

"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type MarkdownResultProps = {
  content: string;
};

export function MarkdownResult({ content }: MarkdownResultProps) {
  return (
    <div className="markdown-body text-[15px] leading-relaxed text-zinc-800 dark:text-zinc-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mb-4 mt-8 text-2xl font-bold tracking-tight text-zinc-900 first:mt-0 dark:text-zinc-50">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mb-3 mt-8 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mb-2 mt-6 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-4 text-zinc-700 last:mb-0 dark:text-zinc-300">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="mb-4 list-disc space-y-1 pl-6 text-zinc-700 dark:text-zinc-300">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-4 list-decimal space-y-1 pl-6 text-zinc-700 dark:text-zinc-300">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
              {children}
            </strong>
          ),
          hr: () => (
            <hr className="my-8 border-0 border-t border-zinc-200 dark:border-zinc-700" />
          ),
          blockquote: ({ children }) => (
            <blockquote className="mb-4 border-l-4 border-amber-400 bg-amber-50/80 py-2 pl-4 text-zinc-700 dark:border-amber-500/70 dark:bg-amber-950/30 dark:text-zinc-200">
              {children}
            </blockquote>
          ),
          code: ({ className, children, ...props }) => {
            const isBlock = /language-/.test(className ?? "");
            if (isBlock) {
              return (
                <code
                  className={`${className} my-4 block overflow-x-auto rounded-lg bg-zinc-900 p-4 text-sm text-zinc-100`}
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <code
                className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[0.9em] text-rose-700 dark:bg-zinc-800 dark:text-rose-300"
                {...props}
              >
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="mb-4 overflow-x-auto rounded-lg bg-zinc-900 p-4 text-sm text-zinc-100">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="my-6 overflow-x-auto rounded-xl border border-zinc-200 shadow-sm dark:border-zinc-700 dark:shadow-none">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-gradient-to-b from-zinc-100 to-zinc-50 dark:from-zinc-800 dark:to-zinc-900">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-zinc-200 bg-white dark:divide-zinc-700 dark:bg-zinc-950">
              {children}
            </tbody>
          ),
          tr: ({ children }) => <tr className="transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-900/80">{children}</tr>,
          th: ({ children }) => (
            <th className="whitespace-nowrap px-4 py-3 font-semibold text-zinc-900 dark:text-zinc-100">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="align-top px-4 py-3 text-zinc-700 dark:text-zinc-300">
              {children}
            </td>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              className="font-medium text-amber-700 underline decoration-amber-400/60 underline-offset-2 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

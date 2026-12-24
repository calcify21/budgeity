import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Copy, Check, ExternalLink, AlertCircle, Info, Lightbulb } from "lucide-react";
import { cn } from "../../utils";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className,
}) => {
  return (
    <div
      className={cn(
        "max-w-none text-[14px] leading-[1.68] text-slate-700 dark:text-zinc-300 break-words select-text",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          // Clean, typography-first headings
          h1: ({ children }) => (
            <h1 className="text-[19px] font-semibold tracking-tight text-slate-900 dark:text-white mt-5 mb-2 first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-[16px] font-semibold tracking-tight text-slate-900 dark:text-white mt-5 mb-2 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-[14.5px] font-semibold text-slate-900 dark:text-zinc-100 mt-4 mb-1.5 first:mt-0">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-[13.5px] font-semibold text-slate-800 dark:text-zinc-200 mt-3 mb-1">
              {children}
            </h4>
          ),
          h5: ({ children }) => (
            <h5 className="text-[13px] font-medium text-slate-700 dark:text-zinc-300 mt-2 mb-0.5">
              {children}
            </h5>
          ),
          p: ({ children }) => (
            <p className="leading-[1.68] my-2.5 first:mt-0 last:mb-0 text-slate-700 dark:text-zinc-300">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-900 dark:text-zinc-100">
              {children}
            </strong>
          ),

          // Refined unordered lists with clean muted dots
          ul: ({ children }) => (
            <ul className="my-3 space-y-2 pl-0 list-none">
              {React.Children.toArray(children)
                .filter((child) => React.isValidElement(child))
                .map((child: any, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400/70 dark:bg-zinc-500 shrink-0 mt-[9px]" />
                    <div className="flex-1 min-w-0 leading-[1.65] [&>p]:my-0">
                      {child.props?.children}
                    </div>
                  </li>
                ))}
            </ul>
          ),

          // Badge-styled numbered lists (clean airy step cards)
          ol: ({ children }) => (
            <ol className="my-3.5 space-y-3 pl-0 list-none">
              {React.Children.toArray(children)
                .filter((child) => React.isValidElement(child))
                .map((child: any, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-zinc-800/90 text-slate-600 dark:text-zinc-300 text-[11px] font-semibold tabular-nums flex items-center justify-center shrink-0 mt-0.5 select-none">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0 leading-[1.65] [&>p]:my-0 [&>p+p]:mt-1">
                      {child.props?.children}
                    </div>
                  </li>
                ))}
            </ol>
          ),
          li: ({ children }) => <li>{children}</li>,

          // Subtle hairline divider
          hr: () => (
            <hr className="border-t border-slate-200/70 dark:border-zinc-800/70 my-4" />
          ),

          // Safe external links
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300 font-medium underline decoration-brand-500/30 hover:decoration-brand-500 underline-offset-2 transition-colors"
            >
              {children}
              <ExternalLink size={10} className="opacity-60 inline shrink-0" />
            </a>
          ),

          // Calm minimal callouts
          blockquote: ({ children }) => {
            const textContent = React.Children.toArray(children)
              .map((c: any) => {
                if (c?.props?.children) {
                  return React.Children.toArray(c.props.children).join(" ");
                }
                return c?.toString() || "";
              })
              .join(" ");

            const isWarning = /warning|alert|caution/i.test(textContent);
            const isTip = /tip|suggestion|idea/i.test(textContent);

            let boxColor =
              "border-slate-300/80 bg-slate-50/80 text-slate-700 dark:border-zinc-700 dark:bg-zinc-900/50 dark:text-zinc-300";
            let Icon = Info;

            if (isWarning) {
              boxColor =
                "border-rose-400/70 bg-rose-50/50 text-rose-800 dark:border-rose-500/50 dark:bg-rose-950/20 dark:text-rose-300";
              Icon = AlertCircle;
            } else if (isTip) {
              boxColor =
                "border-amber-400/70 bg-amber-50/50 text-amber-900 dark:border-amber-500/50 dark:bg-amber-950/20 dark:text-amber-300";
              Icon = Lightbulb;
            }

            return (
              <div
                className={cn(
                  "border-l-2 px-3.5 py-2.5 rounded-r-xl my-3 text-[13px] flex gap-2.5 items-start text-left",
                  boxColor,
                )}
              >
                <Icon size={14} className="shrink-0 mt-0.5 opacity-80" />
                <div className="leading-relaxed flex-1 [&>p]:my-0">{children}</div>
              </div>
            );
          },

          // Minimal hairline tables
          table: ({ children }) => (
            <div className="w-full overflow-x-auto my-3.5 rounded-xl border border-slate-200/70 dark:border-zinc-800/70">
              <table className="w-full text-left border-collapse text-[12.5px] select-text">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-50/80 dark:bg-zinc-900/60 border-b border-slate-200/70 dark:border-zinc-800/70">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/50">
              {children}
            </tbody>
          ),
          tr: ({ children }) => (
            <tr className="hover:bg-slate-50/60 dark:hover:bg-zinc-900/30 transition-colors">
              {children}
            </tr>
          ),
          th: ({ children }) => (
            <th className="px-3.5 py-2 font-semibold text-slate-500 dark:text-zinc-400 text-[11px] uppercase tracking-wide">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3.5 py-2 text-slate-700 dark:text-zinc-300 tabular-nums">
              {children}
            </td>
          ),

          // Code blocks & sleek inline pills
          code: ({ className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || "");
            const language = match ? match[1] : "";
            const codeString = String(children).replace(/\n$/, "");
            const inline = !match;

            if (!inline && language) {
              return <CodeBlock code={codeString} language={language} />;
            }

            return (
              <code
                className="bg-slate-100 dark:bg-zinc-800/80 px-1.5 py-0.5 rounded-md text-[12.5px] font-mono text-slate-800 dark:text-zinc-200"
                {...props}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

const CodeBlock: React.FC<{ code: string; language: string }> = ({
  code,
  language,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="w-full border border-slate-200/70 dark:border-zinc-800 rounded-xl overflow-hidden my-3.5 bg-zinc-950 flex flex-col">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-zinc-900 border-b border-zinc-800/80">
        <span className="text-[10px] font-semibold uppercase text-zinc-400 tracking-wider">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="px-2 py-1 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors flex items-center gap-1 text-[10px] font-medium cursor-pointer"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check size={11} className="text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy size={11} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="text-xs overflow-x-auto select-text font-mono leading-relaxed">
        <SyntaxHighlighter
          language={language}
          style={vscDarkPlus}
          customStyle={{
            margin: 0,
            padding: "14px",
            background: "transparent",
            fontSize: "12px",
            lineHeight: "1.6",
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
};

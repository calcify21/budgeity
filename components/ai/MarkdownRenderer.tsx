import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Copy, Check, ExternalLink, AlertCircle, Info, Flame, Lightbulb } from "lucide-react";
import { cn } from "../../utils";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className }) => {
  return (
    <div
      className={cn(
        "prose prose-slate dark:prose-invert max-w-none text-sm text-slate-800 dark:text-zinc-200 space-y-4 break-words select-text",
        className
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
        // 1. Custom Typography
        h1: ({ children }) => <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-5 mb-2">{children}</h1>,
        h2: ({ children }) => <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-4 mb-2">{children}</h2>,
        h3: ({ children }) => <h3 className="text-lg font-bold tracking-tight text-slate-800 dark:text-zinc-100 mt-3 mb-1.5">{children}</h3>,
        h4: ({ children }) => <h4 className="text-base font-bold text-slate-800 dark:text-zinc-200 mt-3 mb-1">{children}</h4>,
        h5: ({ children }) => <h5 className="text-sm font-semibold text-slate-800 dark:text-zinc-200 mt-2 mb-0.5">{children}</h5>,
        p: ({ children }) => <p className="leading-relaxed mb-3 text-[14.5px] font-medium">{children}</p>,
        
        // 2. Lists & Items
        ul: ({ children }) => <ul className="list-disc pl-5 space-y-1 my-3 text-[14px] font-medium">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1 my-3 text-[14px] font-medium">{children}</ol>,
        li: ({ children }) => <li className="pl-1 text-slate-700 dark:text-zinc-300">{children}</li>,

        // 3. Horizontal Rule
        hr: () => <hr className="border-slate-200 dark:border-zinc-800 my-5" />,

        // 4. Hyperlinks (Safe & Animated)
        a: ({ href, children }) => (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-brand-500 hover:text-brand-600 dark:hover:text-brand-400 font-bold underline transition-colors"
          >
            {children}
            <ExternalLink size={10} className="opacity-60 inline shrink-0" />
          </a>
        ),

        // 5. Blockquotes (Styled alert boxes for Tip/Note/Warning)
        blockquote: ({ children }) => {
          // Flatten text children to inspect keywords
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
          const isNote = /note|info|notice/i.test(textContent);

          let boxColor = "border-slate-300 bg-slate-50 text-slate-700 dark:border-zinc-700 dark:bg-zinc-900/40 dark:text-zinc-300";
          let Icon = Info;
          let title = "Info";

          if (isWarning) {
            boxColor = "border-rose-300 bg-rose-50/50 text-rose-800 dark:border-rose-950/40 dark:bg-rose-950/10 dark:text-rose-300";
            Icon = AlertCircle;
            title = "Warning";
          } else if (isTip) {
            boxColor = "border-amber-300 bg-amber-50/50 text-amber-800 dark:border-amber-950/40 dark:bg-amber-950/10 dark:text-amber-300";
            Icon = Lightbulb;
            title = "Tip";
          } else if (isNote) {
            boxColor = "border-brand-300 bg-brand-50/40 text-brand-900 dark:border-brand-950/40 dark:bg-brand-950/10 dark:text-brand-300";
            Icon = Info;
            title = "Note";
          }

          return (
            <div className={cn("border-l-4 p-4 rounded-r-2xl my-4 text-sm font-medium flex gap-3 text-left shadow-sm", boxColor)}>
              <div className="shrink-0 pt-0.5">
                <Icon size={16} />
              </div>
              <div className="space-y-0.5 flex-1">
                <div className="text-xs font-black uppercase tracking-wider opacity-80">{title}</div>
                <div className="leading-relaxed">{children}</div>
              </div>
            </div>
          );
        },

        // 6. Responsive Tables
        table: ({ children }) => (
          <div className="w-full overflow-x-auto my-4 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-sm">
            <table className="w-full text-left border-collapse text-xs select-text">
              {children}
            </table>
          </div>
        ),
        thead: ({ children }) => <thead className="bg-slate-50 dark:bg-zinc-900/60 border-b border-slate-200 dark:border-zinc-800">{children}</thead>,
        tbody: ({ children }) => <tbody className="divide-y divide-slate-100 dark:divide-zinc-900">{children}</tbody>,
        tr: ({ children }) => <tr className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/20 transition-colors">{children}</tr>,
        th: ({ children }) => <th className="px-4 py-3 font-bold text-slate-500 uppercase tracking-wider text-[10px]">{children}</th>,
        td: ({ children }) => <td className="px-4 py-3 text-slate-800 dark:text-zinc-300 font-medium">{children}</td>,

        // 7. Premium Code Block with highlighting & copy button
        code: ({ node, className, children, ...props }) => {
          const match = /language-(\w+)/.exec(className || "");
          const language = match ? match[1] : "";
          const codeString = String(children).replace(/\n$/, "");
          const inline = !match;

          if (!inline && language) {
            return <CodeBlock code={codeString} language={language} />;
          }

          // Inline Code Pills
          return (
            <code
              className="bg-slate-200/50 dark:bg-zinc-800/60 px-1.5 py-0.5 rounded-lg text-xs font-mono font-bold text-brand-600 dark:text-brand-400"
              {...props}
            >
              {children}
            </code>
          );
        }
      }}
    >
      {content}
    </ReactMarkdown>
    </div>
  );
};

// Isolated CodeBlock Component for copying state management
const CodeBlock: React.FC<{ code: string; language: string }> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden my-4 shadow-sm bg-zinc-950 flex flex-col">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-zinc-900 border-b border-zinc-800/80">
        <span className="text-[10px] font-black uppercase text-zinc-500 tracking-wider">
          {language}
        </span>
        <button
          onClick={handleCopy}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all flex items-center gap-1 text-[10px] font-bold"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check size={11} className="text-emerald-400" />
              <span className="text-emerald-400">Copied!</span>
            </>
          ) : (
            <>
              <Copy size={11} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Syntax Highlighting Container */}
      <div className="text-xs overflow-x-auto select-text font-mono leading-relaxed max-w-full">
        <SyntaxHighlighter
          language={language}
          style={vscDarkPlus}
          customStyle={{
            margin: 0,
            padding: "16px",
            background: "transparent",
            fontSize: "12px",
            lineHeight: "1.6"
          }}
          codeTagProps={{
            style: {
              fontFamily: "var(--font-mono, monospace)"
            }
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
};

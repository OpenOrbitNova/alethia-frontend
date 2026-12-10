import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export interface ShowcaseContentProps {
  tagline?: string;
  subtext?: string;
  bulletPoints?: string[];
  showcaseMarkdown?: string;
  fallbackDescription?: string;
  primaryColor: string;
  textColor: string;
  isDark: boolean;
}

/**
 * Lightweight safe inline markdown renderer for formatting:
 * **bold**, *italic*, `code`, [link](url)
 */
function renderInlineMarkdown(text: string, primaryColor: string): React.ReactNode[] {
  // Regex pattern matching links, bold, italic, code
  const regex = /(\[.*?\]\(.*?\)|\*\*.*?\*\*|\*.*?\*|`.*?`)/g;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (!part) return null;

    // Link: [label](url)
    const linkMatch = part.match(/^\[(.*?)\]\((.*?)\)$/);
    if (linkMatch) {
      const [, label, url] = linkMatch;
      return (
        <a
          key={index}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:opacity-80 transition-opacity"
          style={{ color: primaryColor }}
        >
          {label}
        </a>
      );
    }

    // Bold: **text**
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={index} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Italic: *text*
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={index} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    // Inline code: `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={index}
          className="font-mono text-xs px-1.5 py-0.5 rounded bg-black/25 border border-white/10"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

export const ShowcaseContent: React.FC<ShowcaseContentProps> = ({
  tagline,
  subtext,
  bulletPoints,
  showcaseMarkdown,
  fallbackDescription,
  primaryColor,
  textColor,
  isDark,
}) => {
  // 1. If explicit Markdown string is provided, parse and render markdown blocks
  if (showcaseMarkdown && showcaseMarkdown.trim().length > 0) {
    const lines = showcaseMarkdown.split('\n');
    const elements: React.ReactNode[] = [];
    let currentList: string[] = [];

    const flushList = () => {
      if (currentList.length > 0) {
        const listItems = [...currentList];
        currentList = [];
        elements.push(
          <div key={`list-${elements.length}`} className="pt-2 space-y-3">
            {listItems.map((item, idx) => (
              <div key={idx} className="flex items-start space-x-2.5 text-xs">
                <CheckCircle2
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: primaryColor }}
                />
                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                  {renderInlineMarkdown(item, primaryColor)}
                </span>
              </div>
            ))}
          </div>
        );
      }
    };

    lines.forEach((rawLine, idx) => {
      const line = rawLine.trim();

      // Check if it's a bullet point item
      const bulletMatch = line.match(/^[-*+•]\s+(.*)$/);
      if (bulletMatch) {
        currentList.push(bulletMatch[1]);
        return;
      }

      // If not a list item, flush any pending list
      flushList();

      if (!line) {
        return;
      }

      // H1: # Heading
      if (line.startsWith('# ')) {
        elements.push(
          <h2
            key={idx}
            className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-extrabold tracking-tight leading-tight"
            style={{ color: textColor }}
          >
            {renderInlineMarkdown(line.slice(2), primaryColor)}
          </h2>
        );
        return;
      }

      // H2: ## Subheading
      if (line.startsWith('## ')) {
        elements.push(
          <h3
            key={idx}
            className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight"
            style={{ color: textColor }}
          >
            {renderInlineMarkdown(line.slice(3), primaryColor)}
          </h3>
        );
        return;
      }

      // H3: ### Small Heading
      if (line.startsWith('### ')) {
        elements.push(
          <h4
            key={idx}
            className="text-sm sm:text-base lg:text-lg font-semibold tracking-tight"
            style={{ color: textColor }}
          >
            {renderInlineMarkdown(line.slice(4), primaryColor)}
          </h4>
        );
        return;
      }

      // Standard Paragraph
      elements.push(
        <p
          key={idx}
          className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}
        >
          {renderInlineMarkdown(line, primaryColor)}
        </p>
      );
    });

    flushList();

    return <div className="space-y-3 sm:space-y-4 max-w-lg w-full">{elements}</div>;
  }

  // 2. Structured Layout: Tagline + Subtext + Points (or default fallbacks)
  const resolvedTagline = tagline || 'Seamless identity & access orchestration';
  const resolvedSubtext = subtext || fallbackDescription;
  const defaultPoints = [
    'Strict tenant isolation & token protection',
    'Enterprise single sign-on & multi-method auth',
    'Audited and encrypted session lifecycle',
  ];
  const resolvedPoints =
    bulletPoints && bulletPoints.length > 0 ? bulletPoints : defaultPoints;

  return (
    <div className="space-y-3 sm:space-y-4 max-w-lg w-full">
      <h2
        className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-extrabold tracking-tight leading-tight"
        style={{ color: textColor }}
      >
        {renderInlineMarkdown(resolvedTagline, primaryColor)}
      </h2>

      {resolvedSubtext && (
        <p
          className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}
        >
          {renderInlineMarkdown(resolvedSubtext, primaryColor)}
        </p>
      )}

      {resolvedPoints.length > 0 && (
        <div className="pt-2 sm:pt-4 space-y-2.5 sm:space-y-3">
          {resolvedPoints.map((point, idx) => (
            <div key={idx} className="flex items-start space-x-2.5 text-xs sm:text-sm">
              <CheckCircle2
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: primaryColor }}
              />
              <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                {renderInlineMarkdown(point, primaryColor)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};


import { Fragment } from "react";

const inlinePattern = /(\*\*[^*]+\*\*|==[^=]+==)/g;

function InlineContent({ value }) {
  return String(value || "").split(inlinePattern).filter(Boolean).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={`${part}-${index}`} className="font-bold text-slate-800">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("==") && part.endsWith("==")) {
      return <mark key={`${part}-${index}`} className="rounded bg-amber-100 px-1 text-inherit">{part.slice(2, -2)}</mark>;
    }
    return <Fragment key={`${part}-${index}`}>{part}</Fragment>;
  });
}

export default function FormattedJobDescription({ value, className = "" }) {
  const lines = String(value || "").split("\n");
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const unordered = line.match(/^\s*[-*]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);

    if (unordered || ordered) {
      const isOrdered = Boolean(ordered);
      const items = [];
      while (index < lines.length) {
        const match = lines[index].match(isOrdered ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-*]\s+(.+)$/);
        if (!match) break;
        items.push(match[1]);
        index += 1;
      }
      const Tag = isOrdered ? "ol" : "ul";
      blocks.push(
        <Tag key={`list-${index}`} className={`${isOrdered ? "list-decimal" : "list-disc"} space-y-2 pl-5`}>
          {items.map((item, itemIndex) => <li key={`${item}-${itemIndex}`}><InlineContent value={item} /></li>)}
        </Tag>
      );
      continue;
    }

    blocks.push(line.trim()
      ? <p key={`line-${index}`}><InlineContent value={line} /></p>
      : <div key={`line-${index}`} className="h-2" aria-hidden="true" />);
    index += 1;
  }

  return <div className={`space-y-3 text-sm leading-7 text-gray-500 ${className}`}>{blocks}</div>;
}

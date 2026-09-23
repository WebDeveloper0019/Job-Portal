import React from "react";

const safeUrl = (value, { image = false } = {}) => {
  const url = String(value || "").trim();
  if (url.startsWith("/")) return url;
  if (/^https:\/\//i.test(url)) return url;
  if (!image && /^mailto:/i.test(url)) return url;
  return "";
};

const inlinePattern = /(!?\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|~~[^~]+~~|\+\+[^+]+\+\+|`[^`]+`|<u>[^<]+<\/u>|\*[^*]+\*)/g;

function InlineMarkdown({ text }) {
  return String(text || "").split(inlinePattern).filter(Boolean).map((part, index) => {
    const image = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (image) {
      const src = safeUrl(image[2], { image: true });
      return src ? (
        <React.Fragment key={index}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={image[1]} loading="lazy" className="my-5 max-h-[520px] w-full rounded-2xl bg-orange-50 object-contain" />
        </React.Fragment>
      ) : image[1];
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const href = safeUrl(link[2]);
      return href ? <a key={index} href={href} target={href.startsWith("https://") ? "_blank" : undefined} rel={href.startsWith("https://") ? "noopener noreferrer" : undefined} className="font-semibold text-orange-600 underline">{link[1]}</a> : link[1];
    }
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("~~") && part.endsWith("~~")) return <del key={index}>{part.slice(2, -2)}</del>;
    if (part.startsWith("++") && part.endsWith("++")) return <u key={index}>{part.slice(2, -2)}</u>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index} className="rounded bg-gray-100 px-1.5 py-0.5 text-[0.92em] text-gray-800">{part.slice(1, -1)}</code>;
    if (part.startsWith("<u>") && part.endsWith("</u>")) return <u key={index}>{part.slice(3, -4)}</u>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

const tableCells = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
const isTableDivider = (line = "") => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);

export const getArticleHeadings = (content = "") => String(content).split(/\r?\n/)
  .map((line) => line.match(/^#{2,3}\s+(.+)$/)?.[1]?.trim())
  .filter(Boolean);

export default function MarkdownArticle({ content = "" }) {
  const lines = String(content).replace(/\r/g, "").split("\n");
  const blocks = [];
  for (let index = 0; index < lines.length;) {
    const line = lines[index].trim();
    if (!line) { index += 1; continue; }
    if (line.startsWith("```")) {
      const language = line.slice(3).trim();
      const code = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) code.push(lines[index++]);
      if (index < lines.length) index += 1;
      blocks.push({ type: "codeBlock", language, text: code.join("\n") });
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) { blocks.push({ type: `h${heading[1].length}`, text: heading[2] }); index += 1; continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { blocks.push({ type: "hr" }); index += 1; continue; }
    if (index + 1 < lines.length && line.includes("|") && isTableDivider(lines[index + 1])) {
      const headers = tableCells(line);
      const rows = [];
      index += 2;
      while (index < lines.length && lines[index].trim().includes("|") && lines[index].trim()) rows.push(tableCells(lines[index++]));
      blocks.push({ type: "table", headers, rows });
      continue;
    }
    if (/^[-*]\s+\[[ xX]\]\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^[-*]\s+\[[ xX]\]\s+/.test(lines[index].trim())) {
        const match = lines[index++].trim().match(/^[-*]\s+\[([ xX])\]\s+(.+)$/);
        items.push({ checked: match[1].toLowerCase() === "x", text: match[2] });
      }
      blocks.push({ type: "tasks", items });
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index].trim())) items.push(lines[index++].trim().replace(/^[-*]\s+/, ""));
      blocks.push({ type: "ul", items }); continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^\d+\.\s+/.test(lines[index].trim())) items.push(lines[index++].trim().replace(/^\d+\.\s+/, ""));
      blocks.push({ type: "ol", items }); continue;
    }
    if (line.startsWith("> ")) { blocks.push({ type: "quote", text: line.slice(2) }); index += 1; continue; }
    const paragraph = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !/^(#{1,6})\s+|^[-*]\s+|^\d+\.\s+|^>\s+|^```|^(-{3,}|\*{3,}|_{3,})$/.test(lines[index].trim()) && !(index + 1 < lines.length && lines[index].includes("|") && isTableDivider(lines[index + 1]))) paragraph.push(lines[index++].trim());
    blocks.push({ type: "p", text: paragraph.join(" ") });
  }

  return <div className="space-y-6">{blocks.map((block, index) => {
    if (/^h[1-6]$/.test(block.type)) {
      const Heading = block.type;
      const sizes = { h1: "text-3xl", h2: "text-2xl", h3: "text-xl", h4: "text-lg", h5: "text-base", h6: "text-sm uppercase tracking-wide" };
      return <Heading key={index} className={`heading-font pt-3 font-extrabold ${sizes[block.type]}`}><InlineMarkdown text={block.text} /></Heading>;
    }
    if (block.type === "ul" || block.type === "ol") {
      const ListTag = block.type;
      return <ListTag key={index} className={`${block.type === "ol" ? "list-decimal" : "list-disc"} space-y-2 pl-6 text-sm leading-8 text-gray-600 md:text-base`}>{block.items.map((item, itemIndex) => <li key={itemIndex}><InlineMarkdown text={item} /></li>)}</ListTag>;
    }
    if (block.type === "tasks") return <ul key={index} className="space-y-3">{block.items.map((item, itemIndex) => <li key={itemIndex} className="flex gap-3 text-sm leading-7 text-gray-600 md:text-base"><input type="checkbox" checked={item.checked} readOnly className="mt-1 h-4 w-4 accent-orange-500" /><span className={item.checked ? "line-through opacity-70" : ""}><InlineMarkdown text={item.text} /></span></li>)}</ul>;
    if (block.type === "quote") return <blockquote key={index} className="border-l-4 border-orange-400 bg-orange-50 px-5 py-4 text-gray-700"><InlineMarkdown text={block.text} /></blockquote>;
    if (block.type === "codeBlock") return <pre key={index} className="overflow-x-auto rounded-2xl bg-gray-950 p-5 text-sm leading-7 text-gray-100"><code data-language={block.language || undefined}>{block.text}</code></pre>;
    if (block.type === "hr") return <hr key={index} className="border-orange-100" />;
    if (block.type === "table") return <div key={index} className="overflow-x-auto rounded-2xl border border-gray-200"><table className="w-full border-collapse text-left text-sm"><thead className="bg-orange-50"><tr>{block.headers.map((cell, cellIndex) => <th key={cellIndex} className="border-b border-gray-200 px-4 py-3 font-black text-gray-900"><InlineMarkdown text={cell} /></th>)}</tr></thead><tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex} className="even:bg-gray-50">{block.headers.map((_, cellIndex) => <td key={cellIndex} className="border-b border-gray-100 px-4 py-3 text-gray-600"><InlineMarkdown text={row[cellIndex] || ""} /></td>)}</tr>)}</tbody></table></div>;
    return <p key={index} className="text-sm leading-8 text-gray-600 md:text-base"><InlineMarkdown text={block.text} /></p>;
  })}</div>;
}

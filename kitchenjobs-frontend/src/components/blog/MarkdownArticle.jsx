import React from "react";

const safeUrl = (value, { image = false } = {}) => {
  const url = String(value || "").trim();
  if (url.startsWith("/")) return url;
  if (/^https:\/\//i.test(url)) return url;
  if (!image && /^mailto:/i.test(url)) return url;
  return "";
};

const inlinePattern = /(!?\[[^\]]*\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g;

function InlineMarkdown({ text }) {
  return String(text || "").split(inlinePattern).filter(Boolean).map((part, index) => {
    const image = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (image) {
      const src = safeUrl(image[2], { image: true });
      return src ? <img key={index} src={src} alt={image[1]} loading="lazy" className="my-5 max-h-[520px] w-full rounded-2xl object-cover" /> : image[1];
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const href = safeUrl(link[2]);
      return href ? <a key={index} href={href} target={href.startsWith("https://") ? "_blank" : undefined} rel={href.startsWith("https://") ? "noreferrer" : undefined} className="font-semibold text-orange-600 underline">{link[1]}</a> : link[1];
    }
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

export const getArticleHeadings = (content = "") => String(content).split(/\r?\n/)
  .map((line) => line.match(/^##\s+(.+)$/)?.[1]?.trim())
  .filter(Boolean);

export default function MarkdownArticle({ content = "" }) {
  const lines = String(content).replace(/\r/g, "").split("\n");
  const blocks = [];
  for (let index = 0; index < lines.length;) {
    const line = lines[index].trim();
    if (!line) { index += 1; continue; }
    const heading = line.match(/^(#{2,4})\s+(.+)$/);
    if (heading) { blocks.push({ type: `h${heading[1].length}`, text: heading[2] }); index += 1; continue; }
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
    while (index < lines.length && lines[index].trim() && !/^(#{2,4})\s+|^[-*]\s+|^\d+\.\s+|^>\s+/.test(lines[index].trim())) paragraph.push(lines[index++].trim());
    blocks.push({ type: "p", text: paragraph.join(" ") });
  }
  return <div className="space-y-6">{blocks.map((block, index) => {
    if (block.type === "h2") return <h2 key={index} className="heading-font pt-3 text-2xl font-extrabold"><InlineMarkdown text={block.text} /></h2>;
    if (block.type === "h3") return <h3 key={index} className="heading-font pt-2 text-xl font-bold"><InlineMarkdown text={block.text} /></h3>;
    if (block.type === "h4") return <h4 key={index} className="heading-font font-bold"><InlineMarkdown text={block.text} /></h4>;
    if (block.type === "ul" || block.type === "ol") {
      const List = block.type;
      return <List key={index} className={`${block.type === "ol" ? "list-decimal" : "list-disc"} space-y-2 pl-6 text-sm leading-8 text-gray-600 md:text-base`}>{block.items.map((item, itemIndex) => <li key={itemIndex}><InlineMarkdown text={item} /></li>)}</List>;
    }
    if (block.type === "quote") return <blockquote key={index} className="border-l-4 border-orange-400 bg-orange-50 px-5 py-4 text-gray-700"><InlineMarkdown text={block.text} /></blockquote>;
    return <p key={index} className="text-sm leading-8 text-gray-600 md:text-base"><InlineMarkdown text={block.text} /></p>;
  })}</div>;
}

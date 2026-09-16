"use client";

import { useEffect, useRef } from "react";
import {
  Bold,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
} from "lucide-react";

const escapeHtml = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");

const safeUrl = (value, { image = false } = {}) => {
  const url = String(value || "").trim();
  if (url.startsWith("/")) return url;
  if (/^https:\/\//i.test(url)) return url;
  if (!image && /^mailto:/i.test(url)) return url;
  return "";
};

const inlineMarkdownToHtml = (value = "") => {
  let html = escapeHtml(value);
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_match, alt, rawUrl) => {
    const url = safeUrl(rawUrl, { image: true });
    return url ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}">` : escapeHtml(alt);
  });
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label, rawUrl) => {
    const url = safeUrl(rawUrl);
    return url ? `<a href="${escapeHtml(url)}">${label}</a>` : label;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return html;
};

export const markdownToEditorHtml = (content = "") => {
  const lines = String(content).replace(/\r/g, "").split("\n");
  const blocks = [];
  for (let index = 0; index < lines.length;) {
    const line = lines[index].trim();
    if (!line) { index += 1; continue; }
    const heading = line.match(/^(#{2,4})\s+(.+)$/);
    if (heading) {
      blocks.push(`<h${heading[1].length}>${inlineMarkdownToHtml(heading[2])}</h${heading[1].length}>`);
      index += 1;
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index].trim())) {
        items.push(`<li>${inlineMarkdownToHtml(lines[index++].trim().replace(/^[-*]\s+/, ""))}</li>`);
      }
      blocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^\d+\.\s+/.test(lines[index].trim())) {
        items.push(`<li>${inlineMarkdownToHtml(lines[index++].trim().replace(/^\d+\.\s+/, ""))}</li>`);
      }
      blocks.push(`<ol>${items.join("")}</ol>`);
      continue;
    }
    if (line.startsWith("> ")) {
      blocks.push(`<blockquote>${inlineMarkdownToHtml(line.slice(2))}</blockquote>`);
      index += 1;
      continue;
    }
    const paragraph = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !/^(#{2,4})\s+|^[-*]\s+|^\d+\.\s+|^>\s+/.test(lines[index].trim())) {
      paragraph.push(lines[index++].trim());
    }
    blocks.push(`<p>${inlineMarkdownToHtml(paragraph.join(" "))}</p>`);
  }
  return blocks.join("") || "<p><br></p>";
};

const nodeToMarkdown = (node, listIndex = 0) => {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || "";
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const tag = node.tagName.toLowerCase();
  const children = () => [...node.childNodes].map((child) => nodeToMarkdown(child)).join("");
  if (tag === "br") return "\n";
  if (tag === "strong" || tag === "b") return `**${children()}**`;
  if (tag === "em" || tag === "i") return `*${children()}*`;
  if (tag === "h2" || tag === "h3" || tag === "h4") return `${"#".repeat(Number(tag[1]))} ${children().trim()}\n\n`;
  if (tag === "blockquote") return `> ${children().trim()}\n\n`;
  if (tag === "a") {
    const href = safeUrl(node.getAttribute("href"));
    return href ? `[${children()}](${href})` : children();
  }
  if (tag === "img") {
    const src = safeUrl(node.getAttribute("src"), { image: true });
    return src ? `![${node.getAttribute("alt") || ""}](${src})\n\n` : "";
  }
  if (tag === "ul" || tag === "ol") {
    return [...node.children].map((child, index) => {
      const marker = tag === "ol" ? `${index + 1}.` : "-";
      return `${marker} ${nodeToMarkdown(child, index).trim()}`;
    }).join("\n") + "\n\n";
  }
  if (tag === "li") return [...node.childNodes].map((child) => nodeToMarkdown(child, listIndex)).join("");
  if (tag === "p" || tag === "div") return `${children().trim()}\n\n`;
  return children();
};

export const editorElementToMarkdown = (element) =>
  [...(element?.childNodes || [])]
    .map((node) => nodeToMarkdown(node))
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const tools = [
  { label: "H2", icon: Heading2, command: "formatBlock", value: "h2" },
  { label: "Bold", icon: Bold, command: "bold" },
  { label: "Italic", icon: Italic, command: "italic" },
  { label: "Bullet list", icon: List, command: "insertUnorderedList" },
  { label: "Numbered list", icon: ListOrdered, command: "insertOrderedList" },
  { label: "Quote", icon: Quote, command: "formatBlock", value: "blockquote" },
];

export default function RichBlogEditor({ value, onChange }) {
  const editorRef = useRef(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || document.activeElement === editor) return;
    const html = markdownToEditorHtml(value);
    if (editor.innerHTML !== html) editor.innerHTML = html;
  }, [value]);

  const sync = () => onChange(editorElementToMarkdown(editorRef.current));
  const run = (command, commandValue) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    sync();
  };
  const addLink = () => {
    const url = safeUrl(window.prompt("Enter an HTTPS, mailto, or site-relative link:") || "");
    if (url) run("createLink", url);
  };
  const addImage = () => {
    const url = safeUrl(window.prompt("Enter an HTTPS or site-relative image URL:") || "", { image: true });
    if (url) run("insertImage", url);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100">
      <div className="flex flex-wrap gap-2 border-b border-gray-100 bg-gray-50 p-2">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button key={tool.label} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => run(tool.command, tool.value)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 hover:border-orange-200 hover:text-orange-600" title={tool.label}>
              <Icon size={14} /><span className="hidden sm:inline">{tool.label}</span>
            </button>
          );
        })}
        <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={addLink} className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 hover:border-orange-200 hover:text-orange-600"><LinkIcon size={14} />Link</button>
        <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={addImage} className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 hover:border-orange-200 hover:text-orange-600"><ImageIcon size={14} />Image</button>
      </div>
      <div ref={editorRef} contentEditable suppressContentEditableWarning onInput={sync} data-placeholder="Write the article visually…" className="blog-rich-editor min-h-96 px-5 py-4 font-normal leading-8 text-gray-700 outline-none [&_a]:text-orange-600 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-orange-400 [&_blockquote]:bg-orange-50 [&_blockquote]:px-4 [&_blockquote]:py-3 [&_h2]:my-4 [&_h2]:text-2xl [&_h2]:font-black [&_h3]:my-3 [&_h3]:text-xl [&_h3]:font-bold [&_img]:my-4 [&_img]:max-h-96 [&_img]:max-w-full [&_img]:rounded-xl [&_ol]:list-decimal [&_ol]:pl-7 [&_p]:my-3 [&_strong]:font-black [&_ul]:list-disc [&_ul]:pl-7" />
    </div>
  );
}

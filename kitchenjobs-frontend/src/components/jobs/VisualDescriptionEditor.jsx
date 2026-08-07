"use client";

import { useEffect, useRef } from "react";
import { Bold, Highlighter, List, ListOrdered, Redo2, RemoveFormatting, Undo2 } from "lucide-react";

const escapeHtml = (text) => String(text || "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

const formatInlineHtml = (text) => escapeHtml(text)
  .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  .replace(/==([^=]+)==/g, "<mark>$1</mark>");

const markupToHtml = (markup) => {
  if (!String(markup || "").trim()) return "";
  const lines = String(markup || "").split("\n");
  const html = [];
  let index = 0;
  while (index < lines.length) {
    const bullet = lines[index].match(/^\s*[-*]\s+(.+)$/);
    const numbered = lines[index].match(/^\s*\d+[.)]\s+(.+)$/);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      const items = [];
      while (index < lines.length) {
        const match = lines[index].match(ordered ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-*]\s+(.+)$/);
        if (!match) break;
        items.push(`<li>${formatInlineHtml(match[1])}</li>`);
        index += 1;
      }
      html.push(`<${ordered ? "ol" : "ul"}>${items.join("")}</${ordered ? "ol" : "ul"}>`);
      continue;
    }
    html.push(lines[index] ? `<div>${formatInlineHtml(lines[index])}</div>` : "<div><br></div>");
    index += 1;
  }
  return html.join("");
};

const editorToMarkup = (root) => {
  const serialize = (node) => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || "";
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const tag = node.tagName.toLowerCase();
    const children = () => Array.from(node.childNodes).map(serialize).join("");
    if (tag === "br") return "\n";
    if (tag === "strong" || tag === "b") return `**${children()}**`;
    if (tag === "mark" || (tag === "span" && /background-color/i.test(node.getAttribute("style") || ""))) return `==${children()}==`;
    if (tag === "li") return children().replace(/\n+$/g, "");
    if (tag === "ul") return `${Array.from(node.children).map((item) => `- ${serialize(item).trim()}`).join("\n")}\n`;
    if (tag === "ol") return `${Array.from(node.children).map((item, itemIndex) => `${itemIndex + 1}. ${serialize(item).trim()}`).join("\n")}\n`;
    if (tag === "div" || tag === "p") return `${children()}\n`;
    return children();
  };
  return Array.from(root.childNodes).map(serialize).join("").replace(/\n{3,}/g, "\n\n").replace(/\n+$/g, "");
};

export default function VisualDescriptionEditor({ value, onChange, placeholder, maxLength = 5000, disabled = false }) {
  const editorRef = useRef(null);
  const lastEmittedValueRef = useRef(null);
  const savedRangeRef = useRef(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || value === lastEmittedValueRef.current) return;
    editor.innerHTML = markupToHtml(value);
    lastEmittedValueRef.current = value;
  }, [value]);

  const emitChange = () => {
    const editor = editorRef.current;
    if (!editor) return;
    const nextValue = editorToMarkup(editor);
    if (maxLength && nextValue.length > maxLength) {
      document.execCommand("undo");
      return;
    }
    lastEmittedValueRef.current = nextValue;
    onChange(nextValue);
  };

  const rememberSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection) return;
    editor.focus();
    if (!savedRangeRef.current) return;
    selection.removeAllRanges();
    selection.addRange(savedRangeRef.current);
  };

  const applyFormat = (type) => {
    if (disabled) return;
    const editor = editorRef.current;
    if (!editor) return;
    restoreSelection();
    const command = {
      bold: ["bold", null],
      highlight: ["hiliteColor", "#fef3c7"],
      unordered: ["insertUnorderedList", null],
      ordered: ["insertOrderedList", null],
      clear: ["removeFormat", null],
      undo: ["undo", null],
      redo: ["redo", null],
    }[type];
    if (!command) return;
    document.execCommand(command[0], false, command[1]);
    rememberSelection();
    emitChange();
  };

  const tools = [
    ["bold", Bold, "Bold"],
    ["highlight", Highlighter, "Highlight"],
    ["unordered", List, "Bullets"],
    ["ordered", ListOrdered, "Numbers"],
    ["clear", RemoveFormatting, "Clear style"],
  ];

  return (
    <div className={`overflow-hidden rounded-2xl border border-orange-100 bg-white focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100 ${disabled ? "bg-slate-50 text-slate-500" : ""}`}>
      <div className="flex flex-wrap items-center gap-1.5 border-b border-orange-100 bg-orange-50/50 p-2">
        {tools.map(([type, Icon, label]) => (
          <button key={type} type="button" disabled={disabled} onMouseDown={(event) => { event.preventDefault(); applyFormat(type); }} aria-label={label} title={label} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-slate-600 hover:bg-white hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-40">
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-orange-200" aria-hidden="true" />
        <button type="button" disabled={disabled} onMouseDown={(event) => { event.preventDefault(); applyFormat("undo"); }} aria-label="Undo" title="Undo" className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-orange-600 disabled:opacity-40"><Undo2 className="h-4 w-4" /></button>
        <button type="button" disabled={disabled} onMouseDown={(event) => { event.preventDefault(); applyFormat("redo"); }} aria-label="Redo" title="Redo" className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-orange-600 disabled:opacity-40"><Redo2 className="h-4 w-4" /></button>
      </div>
      <p className="border-b border-orange-50 bg-white px-4 py-2 text-xs text-slate-500">
        Type normally. Select words for Bold or Highlight. Put the cursor on a line to create Bullets or Numbers.
      </p>
      <div
        ref={editorRef}
        contentEditable={!disabled}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Job description"
        aria-disabled={disabled}
        data-placeholder={placeholder}
        onInput={() => { rememberSelection(); emitChange(); }}
        onMouseUp={rememberSelection}
        onKeyUp={rememberSelection}
        onFocus={rememberSelection}
        onBlur={() => {
          if (!editorRef.current?.innerText.trim()) editorRef.current.innerHTML = "";
        }}
        className="min-h-40 w-full px-4 py-3 text-sm leading-7 text-slate-900 outline-none empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)] [&_mark]:rounded [&_mark]:bg-amber-100 [&_mark]:px-1 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_strong]:font-bold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6"
      />
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Italic, Link as LinkIcon, List, ListOrdered, Quote, Redo2, Undo2 } from "lucide-react";

const toolClass = "grid h-9 w-9 place-items-center rounded-lg border text-slate-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600 disabled:opacity-40";

function Tool({ label, active, disabled, onClick, children }) {
  return <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled} onClick={onClick} className={`${toolClass} ${active ? "border-orange-400 bg-orange-100 text-orange-700" : "border-slate-200 bg-white"}`}>{children}</button>;
}

export default function SupportReplyEditor({ value = "", onChange, placeholder = "Write your reply…" }) {
  const editor = useEditor({
    immediatelyRender: false,
    content: value,
    contentType: "markdown",
    extensions: [
      StarterKit.configure({ heading: false, codeBlock: false, horizontalRule: false, link: { openOnClick: false, autolink: true } }),
      Placeholder.configure({ placeholder }),
      Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
    ],
    editorProps: {
      attributes: {
        class: "tiptap min-h-48 px-4 py-3 text-sm leading-7 text-slate-700 outline-none",
        "aria-label": "Support reply editor",
      },
    },
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getMarkdown().trim()),
  });

  useEffect(() => {
    if (!editor || editor.isFocused) return;
    const next = String(value || "").trim();
    if (editor.getMarkdown().trim() !== next) editor.commands.setContent(next, { contentType: "markdown", emitUpdate: false });
  }, [editor, value]);

  if (!editor) return <div className="min-h-48 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />;

  const editLink = () => {
    const entered = window.prompt("Enter an HTTPS or email link:", editor.getAttributes("link").href || "");
    if (entered === null) return;
    if (!entered.trim()) return void editor.chain().focus().extendMarkRange("link").unsetLink().run();
    const href = entered.trim();
    if (!/^https:\/\//i.test(href) && !/^mailto:/i.test(href)) return void window.alert("Use an HTTPS or mailto link.");
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-slate-50 p-2">
        <Tool label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={15} /></Tool>
        <Tool label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={15} /></Tool>
        <Tool label="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={15} /></Tool>
        <Tool label="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={15} /></Tool>
        <Tool label="Quote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={15} /></Tool>
        <Tool label="Add or edit link" active={editor.isActive("link")} onClick={editLink}><LinkIcon size={15} /></Tool>
        <span className="mx-1 h-9 w-px bg-slate-200" aria-hidden="true" />
        <Tool label="Undo" disabled={!editor.can().chain().focus().undo().run()} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={15} /></Tool>
        <Tool label="Redo" disabled={!editor.can().chain().focus().redo().run()} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={15} /></Tool>
      </div>
      <EditorContent editor={editor} className="[&_.tiptap_a]:font-semibold [&_.tiptap_a]:text-orange-600 [&_.tiptap_a]:underline [&_.tiptap_blockquote]:my-3 [&_.tiptap_blockquote]:border-l-4 [&_.tiptap_blockquote]:border-orange-400 [&_.tiptap_blockquote]:bg-orange-50 [&_.tiptap_blockquote]:px-4 [&_.tiptap_blockquote]:py-2 [&_.tiptap_ol]:my-3 [&_.tiptap_ol]:list-decimal [&_.tiptap_ol]:pl-6 [&_.tiptap_p]:my-2 [&_.tiptap_ul]:my-3 [&_.tiptap_ul]:list-disc [&_.tiptap_ul]:pl-6" />
    </div>
  );
}

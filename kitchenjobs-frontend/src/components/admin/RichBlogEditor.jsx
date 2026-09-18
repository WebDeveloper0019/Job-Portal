"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import {
  Bold, Code2, Eraser, Image as ImageIcon, Italic, Link as LinkIcon,
  List, ListChecks, ListOrdered, Minus, Quote, Redo2, Strikethrough,
  Table2, Underline, Undo2, UploadCloud,
} from "lucide-react";

const safeUrl = (value, { image = false } = {}) => {
  const url = String(value || "").trim();
  if (url.startsWith("/")) return url;
  if (/^https:\/\//i.test(url)) return url;
  if (!image && /^mailto:/i.test(url)) return url;
  return "";
};

const buttonClass = "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg border px-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-35";

function ToolButton({ label, active = false, disabled = false, onClick, children }) {
  return <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled} onClick={onClick} className={`${buttonClass} ${active ? "border-orange-400 bg-orange-100 text-orange-700" : "border-gray-200 bg-white text-gray-700 hover:border-orange-200 hover:text-orange-600"}`}>{children}</button>;
}

function Separator() {
  return <span className="mx-1 hidden h-7 w-px bg-gray-200 sm:block" aria-hidden="true" />;
}

export default function RichBlogEditor({ value = "", onChange, onUploadImage }) {
  const imageInputRef = useRef(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const editor = useEditor({
    immediatelyRender: false,
    content: value || "",
    contentType: "markdown",
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: { autolink: true, openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer nofollow" } },
      }),
      Image.configure({ allowBase64: false, inline: false }),
      TableKit.configure({ table: { resizable: true } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: "Write the article visually…" }),
      Markdown.configure({ markedOptions: { gfm: true, breaks: false } }),
    ],
    editorProps: { attributes: { class: "tiptap min-h-96 px-5 py-4 font-normal leading-8 text-gray-700 outline-none", "aria-label": "Blog article content editor" } },
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getMarkdown().trim()),
  });

  useEffect(() => {
    if (!editor || editor.isFocused) return;
    const currentMarkdown = editor.getMarkdown().trim();
    const nextMarkdown = String(value || "").trim();
    if (currentMarkdown !== nextMarkdown) editor.commands.setContent(nextMarkdown, { contentType: "markdown", emitUpdate: false });
  }, [editor, value]);

  if (!editor) return <div className="min-h-96 animate-pulse rounded-xl border border-gray-200 bg-gray-50" />;

  const setBlockType = (event) => {
    const block = event.target.value;
    if (block === "paragraph") editor.chain().focus().setParagraph().run();
    else editor.chain().focus().toggleHeading({ level: Number(block.slice(1)) }).run();
  };
  const currentBlock = [1, 2, 3, 4, 5, 6].find((level) => editor.isActive("heading", { level }));

  const editLink = () => {
    const previousUrl = editor.getAttributes("link").href || "";
    const entered = window.prompt("Enter an HTTPS, mailto, or site-relative link. Leave blank to remove the current link:", previousUrl);
    if (entered === null) return;
    if (!entered.trim()) return void editor.chain().focus().extendMarkRange("link").unsetLink().run();
    const href = safeUrl(entered);
    if (!href) return void window.alert("Use an HTTPS, mailto, or site-relative link.");
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
  };

  const addImage = () => {
    const entered = window.prompt("Enter an HTTPS or site-relative image URL:", "");
    if (entered === null) return;
    const src = safeUrl(entered, { image: true });
    if (!src) return void window.alert("Use an HTTPS or site-relative image URL.");
    const alt = window.prompt("Describe the image for accessibility and SEO:", "") || "";
    editor.chain().focus().setImage({ src, alt: alt.trim() }).run();
  };

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !onUploadImage) return;
    setUploadingImage(true);
    try {
      const uploaded = await onUploadImage(file);
      if (!uploaded?.url) throw new Error("The image upload did not return a URL.");
      const alt = window.prompt("Describe the image for accessibility and SEO:", "") || "";
      editor.chain().focus().setImage({ src: uploaded.url, alt: alt.trim() }).run();
    } catch (error) {
      window.alert(error.message || "Unable to upload this image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const wordCount = editor.getText().trim() ? editor.getText().trim().split(/\s+/).length : 0;

  return <div className="overflow-hidden rounded-xl border border-gray-200 bg-white focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100">
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-gray-200 bg-gray-50 p-2">
      <select value={currentBlock ? `h${currentBlock}` : "paragraph"} onChange={setBlockType} aria-label="Text style" className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 outline-none">
        <option value="paragraph">Paragraph</option>{[1, 2, 3, 4, 5, 6].map((level) => <option key={level} value={`h${level}`}>Heading {level}</option>)}
      </select>
      <Separator />
      <ToolButton label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={15} /></ToolButton>
      <ToolButton label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={15} /></ToolButton>
      <ToolButton label="Underline" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><Underline size={15} /></ToolButton>
      <ToolButton label="Strikethrough" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={15} /></ToolButton>
      <ToolButton label="Inline code" active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()}><Code2 size={15} /></ToolButton>
      <Separator />
      <ToolButton label="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={15} /></ToolButton>
      <ToolButton label="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={15} /></ToolButton>
      <ToolButton label="Task list" active={editor.isActive("taskList")} onClick={() => editor.chain().focus().toggleTaskList().run()}><ListChecks size={15} /></ToolButton>
      <ToolButton label="Quote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={15} /></ToolButton>
      <ToolButton label="Code block" active={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()}><Code2 size={15} /><span className="hidden xl:inline">Block</span></ToolButton>
      <ToolButton label="Horizontal divider" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={15} /></ToolButton>
      <Separator />
      <ToolButton label="Add or edit link" active={editor.isActive("link")} onClick={editLink}><LinkIcon size={15} /></ToolButton>
      <ToolButton label="Insert image" onClick={addImage}><ImageIcon size={15} /></ToolButton>
      <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={uploadImage} />
      <ToolButton label="Upload image" disabled={uploadingImage || !onUploadImage} onClick={() => imageInputRef.current?.click()}><UploadCloud size={15} /><span className="hidden xl:inline">{uploadingImage ? "Uploading…" : "Upload"}</span></ToolButton>
      <ToolButton label="Insert 3 by 3 table" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 size={15} /><span className="hidden xl:inline">Table</span></ToolButton>
      {editor.isActive("table") ? <>
        <ToolButton label="Add table row" onClick={() => editor.chain().focus().addRowAfter().run()}>+ Row</ToolButton>
        <ToolButton label="Add table column" onClick={() => editor.chain().focus().addColumnAfter().run()}>+ Col</ToolButton>
        <ToolButton label="Delete table row" onClick={() => editor.chain().focus().deleteRow().run()}>− Row</ToolButton>
        <ToolButton label="Delete table column" onClick={() => editor.chain().focus().deleteColumn().run()}>− Col</ToolButton>
        <ToolButton label="Delete table" onClick={() => editor.chain().focus().deleteTable().run()}>Delete table</ToolButton>
      </> : null}
      <Separator />
      <ToolButton label="Clear formatting" onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}><Eraser size={15} /></ToolButton>
      <ToolButton label="Undo" disabled={!editor.can().chain().focus().undo().run()} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={15} /></ToolButton>
      <ToolButton label="Redo" disabled={!editor.can().chain().focus().redo().run()} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={15} /></ToolButton>
    </div>
    <EditorContent editor={editor} className="[&_.tiptap_a]:font-semibold [&_.tiptap_a]:text-orange-600 [&_.tiptap_a]:underline [&_.tiptap_blockquote]:my-4 [&_.tiptap_blockquote]:border-l-4 [&_.tiptap_blockquote]:border-orange-400 [&_.tiptap_blockquote]:bg-orange-50 [&_.tiptap_blockquote]:px-4 [&_.tiptap_blockquote]:py-3 [&_.tiptap_code]:rounded [&_.tiptap_code]:bg-gray-100 [&_.tiptap_code]:px-1.5 [&_.tiptap_code]:py-0.5 [&_.tiptap_h1]:my-5 [&_.tiptap_h1]:text-3xl [&_.tiptap_h1]:font-black [&_.tiptap_h2]:my-4 [&_.tiptap_h2]:text-2xl [&_.tiptap_h2]:font-black [&_.tiptap_h3]:my-3 [&_.tiptap_h3]:text-xl [&_.tiptap_h3]:font-bold [&_.tiptap_h4]:my-3 [&_.tiptap_h4]:text-lg [&_.tiptap_h4]:font-bold [&_.tiptap_h5]:my-2 [&_.tiptap_h5]:font-bold [&_.tiptap_h6]:my-2 [&_.tiptap_h6]:font-bold [&_.tiptap_hr]:my-6 [&_.tiptap_img]:my-5 [&_.tiptap_img]:max-h-[520px] [&_.tiptap_img]:max-w-full [&_.tiptap_img]:rounded-xl [&_.tiptap_ol]:my-4 [&_.tiptap_ol]:list-decimal [&_.tiptap_ol]:pl-7 [&_.tiptap_p]:my-3 [&_.tiptap_pre]:my-4 [&_.tiptap_pre]:overflow-x-auto [&_.tiptap_pre]:rounded-xl [&_.tiptap_pre]:bg-gray-950 [&_.tiptap_pre]:p-4 [&_.tiptap_pre]:text-gray-100 [&_.tiptap_table]:my-5 [&_.tiptap_table]:w-full [&_.tiptap_table]:border-collapse [&_.tiptap_td]:border [&_.tiptap_td]:border-gray-300 [&_.tiptap_td]:p-2 [&_.tiptap_th]:border [&_.tiptap_th]:border-gray-300 [&_.tiptap_th]:bg-gray-100 [&_.tiptap_th]:p-2 [&_.tiptap_ul]:my-4 [&_.tiptap_ul]:list-disc [&_.tiptap_ul]:pl-7" />
    <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-500"><span>{wordCount.toLocaleString("en-IN")} words</span><span>Markdown-compatible rich content</span></div>
  </div>;
}

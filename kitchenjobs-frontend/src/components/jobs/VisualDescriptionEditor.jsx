"use client";

import { useRef, useState } from "react";
import {
  Bold,
  Highlighter,
  List,
  ListOrdered,
  Redo2,
  RemoveFormatting,
  Undo2,
} from "lucide-react";
import FormattedJobDescription from "./FormattedJobDescription";

const wrapSelection = (value, start, end, before, after = before) => {
  const selected = value.slice(start, end);
  const fallback = before === "**" ? "important text" : "highlighted text";
  const content = selected || fallback;
  const nextValue = `${value.slice(0, start)}${before}${content}${after}${value.slice(end)}`;
  const nextStart = start + before.length;
  const nextEnd = nextStart + content.length;
  return { nextValue, nextStart, nextEnd };
};

const selectedLineRange = (value, start, end) => {
  const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
  const nextBreak = value.indexOf("\n", end);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  return { lineStart, lineEnd };
};

const toggleList = (value, start, end, ordered = false) => {
  const { lineStart, lineEnd } = selectedLineRange(value, start, end);
  const block = value.slice(lineStart, lineEnd);
  const lines = block.split("\n");
  const listPattern = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/;
  const alreadyList = lines.every((line) => !line.trim() || listPattern.test(line));
  const nextBlock = lines
    .map((line, index) => {
      if (!line.trim()) return line;
      const clean = line.replace(/^\s*(?:[-*]|\d+[.)])\s+/, "");
      if (alreadyList) return clean;
      return ordered ? `${index + 1}. ${clean}` : `- ${clean}`;
    })
    .join("\n");

  return {
    nextValue: `${value.slice(0, lineStart)}${nextBlock}${value.slice(lineEnd)}`,
    nextStart: lineStart,
    nextEnd: lineStart + nextBlock.length,
  };
};

const clearInlineMarkup = (value, start, end) => {
  const hasSelection = end > start;
  const selected = hasSelection ? value.slice(start, end) : value;
  const cleaned = selected
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/==([^=]+)==/g, "$1");
  if (!hasSelection) {
    return {
      nextValue: cleaned,
      nextStart: Math.min(start, cleaned.length),
      nextEnd: Math.min(start, cleaned.length),
    };
  }
  return {
    nextValue: `${value.slice(0, start)}${cleaned}${value.slice(end)}`,
    nextStart: start,
    nextEnd: start + cleaned.length,
  };
};

export default function VisualDescriptionEditor({
  value,
  onChange,
  placeholder,
  maxLength = 5000,
  disabled = false,
}) {
  const textareaRef = useRef(null);
  const historyRef = useRef([String(value || "")]);
  const historyIndexRef = useRef(0);
  const [mode, setMode] = useState("write");

  const updateValue = ({
    nextValue,
    nextStart,
    nextEnd,
    trackHistory = true,
    restoreFocus = false,
  }) => {
    if (maxLength && nextValue.length > maxLength) return;
    if (trackHistory && nextValue !== historyRef.current[historyIndexRef.current]) {
      historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
      historyRef.current.push(nextValue);
      historyIndexRef.current = historyRef.current.length - 1;
    }
    onChange(nextValue);
    if (!restoreFocus) return;
    window.requestAnimationFrame(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      textarea.focus();
      textarea.setSelectionRange(nextStart ?? nextValue.length, nextEnd ?? nextValue.length);
    });
  };

  const handleTextChange = (event) => {
    const nextValue = event.target.value;
    if (maxLength && nextValue.length > maxLength) return;
    if (nextValue !== historyRef.current[historyIndexRef.current]) {
      historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
      historyRef.current.push(nextValue);
      historyIndexRef.current = historyRef.current.length - 1;
    }
    onChange(nextValue);
  };

  const applyFormat = (type) => {
    if (disabled) return;
    setMode("write");
    const textarea = textareaRef.current;
    if (!textarea) return;
    const currentValue = String(value || "");
    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? start;
    let result;

    if (type === "bold") result = wrapSelection(currentValue, start, end, "**");
    if (type === "highlight") result = wrapSelection(currentValue, start, end, "==");
    if (type === "unordered") result = toggleList(currentValue, start, end, false);
    if (type === "ordered") result = toggleList(currentValue, start, end, true);
    if (type === "clear") result = clearInlineMarkup(currentValue, start, end);
    if (type === "undo" && historyIndexRef.current > 0) {
      historyIndexRef.current -= 1;
      const nextValue = historyRef.current[historyIndexRef.current] || "";
      updateValue({
        nextValue,
        nextStart: nextValue.length,
        nextEnd: nextValue.length,
        trackHistory: false,
        restoreFocus: true,
      });
      return;
    }
    if (type === "redo" && historyIndexRef.current < historyRef.current.length - 1) {
      historyIndexRef.current += 1;
      const nextValue = historyRef.current[historyIndexRef.current] || "";
      updateValue({
        nextValue,
        nextStart: nextValue.length,
        nextEnd: nextValue.length,
        trackHistory: false,
        restoreFocus: true,
      });
      return;
    }
    if (!result) return;
    updateValue({ ...result, restoreFocus: true });
  };

  const tools = [
    ["bold", Bold, "Bold"],
    ["highlight", Highlighter, "Highlight"],
    ["unordered", List, "Bullets"],
    ["ordered", ListOrdered, "Numbers"],
    ["clear", RemoveFormatting, "Clear style"],
  ];

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-orange-100 bg-white focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100 ${
        disabled ? "bg-slate-50 text-slate-500" : ""
      }`}
    >
      <div className="flex flex-wrap items-center gap-1.5 border-b border-orange-100 bg-orange-50/50 p-2">
        {tools.map(([type, Icon, label]) => (
          <button
            key={type}
            type="button"
            disabled={disabled}
            onMouseDown={(event) => {
              event.preventDefault();
              applyFormat(type);
            }}
            aria-label={label}
            title={label}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-slate-600 outline-none hover:bg-white hover:text-orange-600 focus-visible:ring-2 focus-visible:ring-orange-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-orange-200" aria-hidden="true" />
        <button
          type="button"
          disabled={disabled}
          onMouseDown={(event) => {
            event.preventDefault();
            applyFormat("undo");
          }}
          aria-label="Undo"
          title="Undo"
          className="rounded-lg p-2 text-slate-500 outline-none hover:bg-white hover:text-orange-600 focus-visible:ring-2 focus-visible:ring-orange-200 disabled:opacity-40"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onMouseDown={(event) => {
            event.preventDefault();
            applyFormat("redo");
          }}
          aria-label="Redo"
          title="Redo"
          className="rounded-lg p-2 text-slate-500 outline-none hover:bg-white hover:text-orange-600 focus-visible:ring-2 focus-visible:ring-orange-200 disabled:opacity-40"
        >
          <Redo2 className="h-4 w-4" />
        </button>
        <span className="ml-auto flex rounded-lg border border-orange-100 bg-white p-1">
          {["write", "preview"].map((item) => (
            <button
              key={item}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setMode(item)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-bold capitalize ${
                mode === item ? "bg-orange-500 text-white" : "text-slate-500 hover:text-orange-600"
              }`}
            >
              {item}
            </button>
          ))}
        </span>
      </div>
      <p className="border-b border-orange-50 bg-white px-4 py-2 text-xs text-slate-500">
        Type normally. Select words for Bold or Highlight. Put the cursor on a line to create Bullets or Numbers.
      </p>
      {mode === "preview" ? (
        <div className="min-h-40 px-4 py-3">
          {String(value || "").trim() ? (
            <FormattedJobDescription value={value} className="text-slate-700" />
          ) : (
            <p className="text-sm leading-7 text-slate-400">{placeholder}</p>
          )}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          value={value || ""}
          disabled={disabled}
          aria-label="Job description"
          onChange={handleTextChange}
          placeholder={placeholder}
          maxLength={maxLength}
          className="min-h-40 w-full resize-y px-4 py-3 text-sm leading-7 text-slate-900 outline-none placeholder:text-slate-400 disabled:bg-slate-50 disabled:text-slate-500"
        />
      )}
    </div>
  );
}

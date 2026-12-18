"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

interface ContentBlock {
  id: number;
  section: string;
  contentJson: string;
  isVisible: boolean;
}

interface Props {
  pageKey: string;
  section: string;
  defaultText: string;
  className?: string;
}

export function EditableDescription({ pageKey, section, defaultText, className }: Props) {
  const [block, setBlock] = useState<ContentBlock | null>(null);
  const [text, setText] = useState(defaultText);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    api.get<ContentBlock[]>(`/api/content-blocks?page=admin-${pageKey}`)
      .then(blocks => {
        const b = blocks.find(x => x.section === section);
        if (b) {
          setBlock(b);
          try {
            const parsed = JSON.parse(b.contentJson);
            if (parsed.text) setText(parsed.text);
          } catch {}
        }
      })
      .catch(() => {});
  }, [pageKey, section]);

  function startEdit() {
    setDraft(text);
    setEditing(true);
    setTimeout(() => textareaRef.current?.focus(), 0);
  }

  async function save() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setSaving(true);
    const contentJson = JSON.stringify({ text: trimmed });
    try {
      if (block) {
        await api.put(`/api/content-blocks/${block.id}`, { contentJson, isVisible: true });
        setBlock(b => b ? { ...b, contentJson } : null);
      } else {
        const created = await api.post<ContentBlock>("/api/content-blocks", {
          page: `admin-${pageKey}`,
          section,
          type: "text",
          contentJson,
          order: 0,
        });
        setBlock(created);
      }
      setText(trimmed);
      setEditing(false);
    } catch {
      // keep editing open on error
    } finally {
      setSaving(false);
    }
  }

  function cancel() {
    setEditing(false);
  }

  if (editing) {
    return (
      <div className={`flex items-start gap-2 ${className ?? ""}`}>
        <textarea
          ref={textareaRef}
          rows={2}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); save(); } if (e.key === "Escape") cancel(); }}
          className="font-ui text-sm text-olive-ui bg-transparent border-b border-olive-ui/40 focus:border-olive-ui outline-none resize-none flex-1 py-0.5"
        />
        <button
          type="button"
          disabled={saving}
          onClick={save}
          className="font-ui text-xs font-normal text-white bg-ink px-2.5 py-1 rounded-tight hover:opacity-80 transition disabled:opacity-40 shrink-0 mt-0.5"
        >
          {saving ? "…" : "Save"}
        </button>
        <button
          type="button"
          onClick={cancel}
          className="font-ui text-xs text-olive-ui hover:text-ink transition shrink-0 mt-0.5"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={startEdit}
      title="Click to edit"
      className={`group flex items-center gap-1.5 text-left ${className ?? ""}`}
    >
      <span className="font-ui text-sm text-olive-ui">{text}</span>
      <svg
        width="12" height="12" viewBox="0 0 16 16" fill="none"
        stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
        className="text-olive-ui/0 group-hover:text-olive-ui/60 transition shrink-0"
      >
        <path d="M11 2l3 3-9 9H2v-3L11 2z" />
      </svg>
    </button>
  );
}

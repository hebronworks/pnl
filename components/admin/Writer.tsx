"use client";

import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extension-placeholder";
import { type Editor, EditorContent, Mark, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";
import type { Node } from "@/lib/cases";
import { Icon } from "./ui";
import { adminImage, MAX_PHOTOS, PHOTO, shrink } from "./api";

/** 강조색 글씨 */
const Accent = Mark.create({ name: "accent", parseHTML: () => [{ tag: "mark" }], renderHTML: () => ["mark", 0] });

const PREFIX = adminImage("");
/** 저장된 파일 이름 <-> 편집기에 보이는 주소 */
const open = (nodes: Node[]): Node[] => nodes.map((n) => (n.type === "image" ? { ...n, attrs: { src: adminImage(n.attrs!.src!) } } : n));
const close = (nodes: Node[]): Node[] => nodes.flatMap((n) => {
  if (n.type !== "image") return [n];
  const src = n.attrs?.src ?? "";
  if (src.startsWith("data:")) return [{ type: "image" as const, attrs: { src } }];
  return src.startsWith(PREFIX) ? [{ type: "image" as const, attrs: { src: src.slice(PREFIX.length) } }] : [];
});

type Props = { start: Node[]; onChange: (body: Node[]) => void; onError: (message: string) => void };

/** 워드처럼 글을 쓰다가 원하는 자리에 사진을 넣는 편집기 */
export default function Writer({ start, onChange, onError }: Props) {
  const live = useRef({ onChange, onError });
  useEffect(() => { live.current = { onChange, onError }; });
  const self = useRef<Editor | null>(null);

  async function addPhotos(files: File[], at?: number) {
    live.current.onError("");
    for (const file of files) {
      try {
        const ed = self.current!;
        const used = ((ed.getJSON().content ?? []) as Node[]).filter((n) => n.type === "image").length;
        if (used >= MAX_PHOTOS) throw new Error(`사진은 한 사례에 ${MAX_PHOTOS}장까지 넣을 수 있습니다.`);
        const src = await shrink(file, PHOTO.side);
        // 사진 바로 아래에 이어서 쓸 수 있게 빈 줄을 하나 둔다
        const nodes = [{ type: "image", attrs: { src } }, { type: "paragraph" }];
        if (at === undefined) ed.chain().focus().insertContent(nodes).run();
        else ed.chain().focus().insertContentAt(at, nodes).run();
      } catch (e) {
        live.current.onError((e as Error).message);
      }
    }
  }
  const photosIn = (data: DataTransfer | null) => [...(data?.files ?? [])].filter((f) => f.type.startsWith("image/"));

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, blockquote: false, code: false, codeBlock: false, horizontalRule: false, italic: false, strike: false, link: false }),
      Accent,
      Image.configure({ allowBase64: true }),
      Placeholder.configure({ showOnlyCurrent: false, placeholder: ({ node }) => (node.type.name === "heading" ? "제목" : "여기에 내용을 적으세요") }),
    ],
    content: { type: "doc", content: open(start) },
    editorProps: {
      attributes: { class: "h-body", role: "textbox", "aria-multiline": "true", "aria-label": "본문" },
      handlePaste: (_, e) => {
        const photos = photosIn(e.clipboardData);
        // 워드·한글은 글을 복사해도 그림 파일을 함께 넣으므로, 글이 없을 때만 사진으로 본다
        if (!photos.length || e.clipboardData?.getData("text/plain").trim()) return false;
        addPhotos(photos);
        return true;
      },
      handleDrop: (view, e, _, moved) => {
        const photos = photosIn(e.dataTransfer);
        if (moved || !photos.length) return false;
        e.preventDefault();
        addPhotos(photos, view.posAtCoords({ left: e.clientX, top: e.clientY })?.pos);
        return true;
      },
      transformPastedHTML: (html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const outside = [...doc.querySelectorAll("img")].filter((i) => !i.src.startsWith(PREFIX));
        // 다른 사이트의 사진 주소는 그대로 쓸 수 없어 뺀다. 편집기 안에서 옮긴 사진은 남긴다
        const lost = outside.filter((i) => !i.src.startsWith("data:image/jpeg"));
        lost.forEach((i) => i.remove());
        doc.querySelectorAll("h1,h4,h5,h6").forEach((h) => { const to = doc.createElement(h.tagName === "H1" ? "h2" : "h3"); to.append(...h.childNodes); h.replaceWith(to); });
        if (lost.length) live.current.onError("글만 붙여 넣었어요. 사진은 '사진 넣기'로 따로 올려 주세요");
        return doc.body.innerHTML;
      },
    },
    onUpdate: ({ editor: ed }) => live.current.onChange(close((ed.getJSON().content ?? []) as Node[])),
  });
  useEffect(() => { self.current = editor; }, [editor]);
  const on = useEditorState({ editor, selector: ({ editor: ed }) => ed && { h: ed.isActive("heading", { level: 2 }) ? 2 : ed.isActive("heading", { level: 3 }) ? 3 : 0, u: ed.isActive("underline"), a: ed.isActive("accent"), b: ed.isActive("bold"), ul: ed.isActive("bulletList"), ol: ed.isActive("orderedList"), img: ed.isActive("image"), undo: ed.can().undo() } });

  // 누를 때 글자 선택이 풀리지 않게 한다
  const keep = { type: "button" as const, onMouseDown: (e: React.MouseEvent) => e.preventDefault() };
  return (
    <div className="ad-paper">
      <div className="ad-tools" role="toolbar" aria-label="글 도구">
        <select aria-label="글씨 모양" value={on?.h ?? 0} onChange={(e) => {
          const level = Number(e.target.value);
          if (level) editor?.chain().focus().setHeading({ level: level as 2 | 3 }).run();
          else editor?.chain().focus().setParagraph().run();
        }}>
          <option value={2}>큰 제목</option>
          <option value={3}>작은 제목</option>
          <option value={0}>본문</option>
        </select>
        <button {...keep} aria-pressed={on?.b} onClick={() => editor?.chain().focus().toggleBold().run()}><b>굵게</b></button>
        <button {...keep} aria-pressed={on?.u} onClick={() => editor?.chain().focus().toggleUnderline().run()}><u>밑줄</u></button>
        <button {...keep} aria-pressed={on?.a} onClick={() => editor?.chain().focus().toggleMark("accent").run()}><mark>강조색</mark></button>
        <button {...keep} aria-pressed={on?.ul} onClick={() => editor?.chain().focus().toggleBulletList().run()}>• 목록</button>
        <button {...keep} aria-pressed={on?.ol} onClick={() => editor?.chain().focus().toggleOrderedList().run()}>1. 목록</button>
        <button {...keep} disabled={!on?.undo} onClick={() => editor?.chain().focus().undo().run()} aria-label="되돌리기"><Icon name="undo" size={20} /></button>
        {on?.img && <button {...keep} onClick={() => editor?.chain().focus().deleteSelection().run()}>사진 빼기</button>}
        <label className="ad-photo"><Icon name="photo" size={20} />사진 넣기<input type="file" accept="image/*" multiple onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; addPhotos(files); }} /></label>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

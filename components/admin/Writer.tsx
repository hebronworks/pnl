"use client";

import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { type Editor, EditorContent, Mark, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";
import type { Node } from "@/lib/cases";
import { adminImage, MAX_PHOTOS, PHOTO, shrink } from "./api";
import { Icon } from "./ui";

/** 강조색 글씨 */
const Accent = Mark.create({ name: "accent", parseHTML: () => [{ tag: "mark" }], renderHTML: () => ["mark", 0] });

/** '글 틀'을 누르면 들어가는 순서 */
const TEMPLATE: Node[] = ["혹시 이런 상황이신가요?", "어떤 사건이었나요?", "쟁점과 피앤엘의 조력", "결과"].flatMap((text): Node[] => [
  { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] }, { type: "paragraph" },
]);

const PREFIX = adminImage("");
/** 저장된 파일 이름 <-> 편집기에 보이는 주소 */
const open = (nodes: Node[]): Node[] => nodes.map((n) => (n.type === "image" ? { ...n, attrs: { src: adminImage(n.attrs!.src!) } } : n));
const stored = (src = "") => (src.startsWith("data:") ? src : src.startsWith(PREFIX) ? src.slice(PREFIX.length) : "");
const close = (nodes: Node[]): Node[] => nodes.flatMap((n) => {
  if (n.type !== "image") return [n];
  const src = stored(n.attrs?.src);
  return src ? [{ type: "image" as const, attrs: { src } }] : [];
});

type Props = { start: Node[]; thumb: string; onChange: (body: Node[]) => void; onThumb: (src: string) => void; onError: (message: string) => void };

/** 블로그처럼 빈 화면에서 글을 쓰고 원하는 자리에 사진을 넣는 편집기 */
export default function Writer({ start, thumb, onChange, onThumb, onError }: Props) {
  const live = useRef({ onChange, onError });
  useEffect(() => { live.current = { onChange, onError }; });
  const self = useRef<Editor | null>(null);

  async function addPhotos(files: File[], at?: number) {
    live.current.onError("");
    for (const file of files) {
      try {
        const ed = self.current!;
        const used = ((ed.getJSON().content ?? []) as Node[]).filter((n) => n.type === "image").length;
        if (used >= MAX_PHOTOS) throw new Error(`사진은 한 사례에 ${MAX_PHOTOS}장까지 넣을 수 있어요`);
        const src = await shrink(file, PHOTO.side);
        // 사진 바로 아래에 이어서 쓸 수 있게 빈 줄을 하나 둔다
        const nodes = [{ type: "image", attrs: { src } }, { type: "paragraph" }];
        // 사진을 고른 상태에서 또 넣으면 바꾸지 않고 그 아래에 넣는다
        const spot = at ?? (ed.isActive("image") ? ed.state.selection.to : undefined);
        if (spot === undefined) ed.chain().focus().insertContent(nodes).run();
        else ed.chain().focus().insertContentAt(spot, nodes).run();
      } catch (e) {
        live.current.onError((e as Error).message);
      }
    }
  }
  const photosIn = (data: DataTransfer | null) => [...(data?.files ?? [])].filter((f) => f.type.startsWith("image/"));

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, code: false, codeBlock: false, italic: false, strike: false, link: false }),
      Accent,
      TextAlign.configure({ types: ["heading", "paragraph"], alignments: ["left", "center"] }),
      Image.configure({ allowBase64: true }),
      // 빈칸 안내 문구는 admin.css 에 있다
      Placeholder.configure({ showOnlyCurrent: false, placeholder: "" }),
    ],
    content: { type: "doc", content: start.length ? open(start) : [{ type: "paragraph" }] },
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
        // 다른 사이트의 사진 주소는 그대로 쓸 수 없어 뺀다. 편집기 안에서 옮긴 사진은 남긴다
        const lost = [...doc.querySelectorAll("img")].filter((i) => !i.src.startsWith(PREFIX) && !i.src.startsWith("data:image/jpeg"));
        lost.forEach((i) => i.remove());
        doc.querySelectorAll("h1,h4,h5,h6").forEach((h) => { const to = doc.createElement(h.tagName === "H1" ? "h2" : "h3"); to.append(...h.childNodes); h.replaceWith(to); });
        if (lost.length) live.current.onError("글만 붙여 넣었어요. 사진은 '사진'으로 따로 올려 주세요");
        return doc.body.innerHTML;
      },
    },
    onUpdate: ({ editor: ed }) => live.current.onChange(close((ed.getJSON().content ?? []) as Node[])),
  });
  useEffect(() => { self.current = editor; }, [editor]);
  const on = useEditorState({ editor, selector: ({ editor: ed }) => ed && {
    h: ed.isActive("heading", { level: 2 }) ? 2 : ed.isActive("heading", { level: 3 }) ? 3 : 0,
    b: ed.isActive("bold"), u: ed.isActive("underline"), a: ed.isActive("accent"), c: ed.isActive({ textAlign: "center" }),
    ul: ed.isActive("bulletList"), ol: ed.isActive("orderedList"), q: ed.isActive("blockquote"),
    img: ed.isActive("image") ? stored(ed.getAttributes("image").src) : "", undo: ed.can().undo(), redo: ed.can().redo(),
  } });

  const run = () => editor!.chain().focus();
  const template = () => (editor!.isEmpty ? run().setContent(TEMPLATE, { emitUpdate: true }).setTextSelection(TEMPLATE[0].content![0].text!.length + 3).run() : run().insertContentAt(editor!.state.doc.content.size, TEMPLATE).run());
  // 누를 때 글자 선택이 풀리지 않게 한다
  const tool = (label: string, act: () => void, pressed?: boolean, face?: React.ReactNode, off = false) => (
    <button key={label} type="button" aria-label={label} title={label} aria-pressed={pressed} disabled={off} onMouseDown={(e) => e.preventDefault()} onClick={act}>{face ?? label}</button>
  );

  return (
    <div className="ad-paper">
      <div className="ad-tools" role="toolbar" aria-label="글 도구">
        <label className="ad-photo"><Icon name="photo" size={20} />사진<input type="file" accept="image/*" multiple onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; addPhotos(files); }} /></label>
        {tool("글 틀", template, undefined, <><Icon name="template" size={20} />글 틀</>)}
        <hr />
        <select aria-label="글씨 모양" value={on?.h ?? 0} onChange={(e) => {
          const level = Number(e.target.value);
          if (level) run().setHeading({ level: level as 2 | 3 }).run();
          else run().setParagraph().run();
        }}>
          <option value={0}>본문</option>
          <option value={2}>큰 제목</option>
          <option value={3}>작은 제목</option>
        </select>
        {tool("굵게", () => run().toggleBold().run(), on?.b, <b>가</b>)}
        {tool("밑줄", () => run().toggleUnderline().run(), on?.u, <u>가</u>)}
        {tool("강조색", () => run().toggleMark("accent").run(), on?.a, <mark>가</mark>)}
        <hr />
        {tool("가운데 맞춤", () => run().setTextAlign(on?.c ? "left" : "center").run(), on?.c, <Icon name="center" size={20} />)}
        {tool("점 목록", () => run().toggleBulletList().run(), on?.ul, <Icon name="bullets" size={20} />)}
        {tool("번호 목록", () => run().toggleOrderedList().run(), on?.ol, <Icon name="numbers" size={20} />)}
        {tool("인용구", () => run().toggleBlockquote().run(), on?.q, <Icon name="quote" size={20} />)}
        {tool("구분선", () => run().setHorizontalRule().run(), undefined, <Icon name="line" size={20} />)}
        <hr />
        {tool("되돌리기", () => run().undo().run(), undefined, <Icon name="undo" size={20} />, !on?.undo)}
        {tool("다시 하기", () => run().redo().run(), undefined, <Icon name="redo" size={20} />, !on?.redo)}
      </div>
      {on?.img && (
        <div className="ad-photo-bar" role="toolbar" aria-label="고른 사진">
          <span>고른 사진</span>
          {on.img === thumb ? <b>썸네일로 쓰는 중</b> : tool("썸네일로 쓰기", () => onThumb(on.img))}
          {tool("사진 빼기", () => run().deleteSelection().run())}
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}

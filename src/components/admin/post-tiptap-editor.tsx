'use client'

import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

interface Props {
  content: string
  onChange: (html: string) => void
}

/** Tiptap editörü — yalnızca post-editor içinde dynamic import ile yüklenir. */
export function PostTiptapEditor({ content, onChange }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: false }),
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({ placeholder: 'Yazına burada başla…' }),
    ],
    content,
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
    editorProps: {
      attributes: {
        'class': 'tiptap min-h-[400px] rounded-xl border border-foreground/15 bg-background p-4 text-sm leading-relaxed outline-none focus:border-primary',
        'aria-label': 'Yazı içeriği',
      },
    },
  })

  if (!editor)
    return <div className="min-h-[400px] rounded-xl border border-foreground/15 p-4 text-sm text-foreground-500">Editör yükleniyor…</div>

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1" role="toolbar" aria-label="Biçimlendirme">
        {[
          { label: 'B', title: 'Kalın', action: () => editor.chain().focus().toggleBold().run(), active: editor.isActive('bold') },
          { label: 'I', title: 'İtalik', action: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive('italic') },
          { label: 'H2', title: 'Başlık 2', action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive('heading', { level: 2 }) },
          { label: 'H3', title: 'Başlık 3', action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), active: editor.isActive('heading', { level: 3 }) },
          { label: '•', title: 'Madde listesi', action: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive('bulletList') },
          { label: '1.', title: 'Numaralı liste', action: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive('orderedList') },
          { label: '❝', title: 'Alıntı', action: () => editor.chain().focus().toggleBlockquote().run(), active: editor.isActive('blockquote') },
          { label: '</>', title: 'Kod bloğu', action: () => editor.chain().focus().toggleCodeBlock().run(), active: editor.isActive('codeBlock') },
        ].map(btn => (
          <button
            key={btn.label}
            type="button"
            title={btn.title}
            aria-label={btn.title}
            aria-pressed={btn.active}
            onClick={btn.action}
            className={`h-8 min-w-8 rounded-md border px-2 text-xs ${btn.active ? 'border-primary bg-primary/20 text-primary' : 'border-foreground/15 hover:bg-foreground/5'}`}
          >
            {btn.label}
          </button>
        ))}
        <button
          type="button"
          title="Bağlantı"
          aria-label="Bağlantı ekle"
          onClick={() => {
            const previous = editor.getAttributes('link').href as string | undefined
            const url = window.prompt('Bağlantı adresi (https://…)', previous ?? 'https://')
            if (url === null)
              return
            if (!url.trim())
              editor.chain().focus().extendMarkRange('link').unsetLink().run()
            else
              editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
          }}
          className="h-8 min-w-8 rounded-md border border-foreground/15 px-2 text-xs hover:bg-foreground/5"
        >
          🔗
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}

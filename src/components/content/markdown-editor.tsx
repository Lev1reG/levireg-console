import { useState } from 'react'
import {
  BoldItalicUnderlineToggles,
  CreateLink,
  DiffSourceToggleWrapper,
  ListsToggle,
  MDXEditor,
  diffSourcePlugin,
  linkDialogPlugin,
  linkPlugin,
  listsPlugin,
  markdownShortcutPlugin,
  toolbarPlugin,
} from '@mdxeditor/editor'
import '@mdxeditor/editor/style.css'
import './markdown-editor.css'

// Loaded lazily by `MarkdownField`: keep MDXEditor out of other routes' bundles.
export default function MarkdownEditor({
  id,
  value,
  invalid,
  onChange,
  onBlur,
}: {
  id: string
  value: string
  invalid: boolean
  onChange: (markdown: string) => void
  onBlur: () => void
}) {
  // Popups (link dialog) portal here so they inherit the themed variables.
  const [container, setContainer] = useState<HTMLDivElement | null>(null)

  return (
    <div ref={setContainer} id={id} data-invalid={invalid}>
      <MDXEditor
        markdown={value}
        // Ignore the normalisation fired on mount, or the sheet would open dirty.
        onChange={(md, initial) => !initial && onChange(md)}
        onBlur={onBlur}
        overlayContainer={container}
        className="mdx-shadcn"
        contentEditableClassName="min-h-32 px-2.5 py-2 text-base md:text-sm [&_a]:text-primary [&_a]:underline [&_ol]:list-decimal [&_ul]:list-disc [&_ol]:pl-5 [&_ul]:pl-5"
        plugins={[
          listsPlugin(),
          linkPlugin(),
          linkDialogPlugin(),
          markdownShortcutPlugin(),
          diffSourcePlugin({ viewMode: 'rich-text' }),
          toolbarPlugin({
            toolbarContents: () => (
              <DiffSourceToggleWrapper>
                <BoldItalicUnderlineToggles options={['Bold', 'Italic']} />
                <ListsToggle options={['bullet', 'number']} />
                <CreateLink />
              </DiffSourceToggleWrapper>
            ),
          }),
        ]}
      />
    </div>
  )
}

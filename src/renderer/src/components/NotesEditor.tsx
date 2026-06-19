import React, { useEffect, useRef, useState } from 'react'
import { marked } from 'marked'
import type { T } from '../i18n'

marked.setOptions({ gfm: true, breaks: true })

export default function NotesEditor(props: {
  t: T
  clientId: string
}): React.JSX.Element {
  const { t } = props
  const [text, setText] = useState('')
  const [mode, setMode] = useState<'edit' | 'preview'>('edit')
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loaded = useRef(false)

  useEffect(() => {
    loaded.current = false
    void (async () => {
      const md = await window.api.readNotes(props.clientId)
      setText(md)
      loaded.current = true
    })()
  }, [props.clientId])

  const onChange = (v: string): void => {
    setText(v)
    if (!loaded.current) return
    setStatus('saving')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      await window.api.writeNotes(props.clientId, v)
      setStatus('saved')
      setTimeout(() => setStatus('idle'), 1200)
    }, 500)
  }

  return (
    <div className="notes-editor">
      <div className="row">
        <div className="notes-tabs">
          <button
            className={'btn' + (mode === 'edit' ? ' primary' : '')}
            onClick={() => setMode('edit')}
          >
            {t('edit')}
          </button>
          <button
            className={'btn' + (mode === 'preview' ? ' primary' : '')}
            onClick={() => setMode('preview')}
          >
            {t('preview')}
          </button>
        </div>
        <div className="spacer" />
        <span className={'status' + (status === 'saved' ? ' saved' : '')}>
          {status === 'saving' && t('saving')}
          {status === 'saved' && '✓ ' + t('saved')}
        </span>
      </div>

      {mode === 'edit' ? (
        <textarea value={text} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <div
          className="markdown-preview"
          dangerouslySetInnerHTML={{ __html: marked.parse(text || '*—*') as string }}
        />
      )}
    </div>
  )
}

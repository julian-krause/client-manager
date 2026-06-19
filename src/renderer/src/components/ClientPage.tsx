import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { AppConfig, Client, FieldDef, PdfInfo } from '@shared/types'
import type { T } from '../i18n'
import NotesEditor from './NotesEditor'
import { Modal, explainError } from './ui'

interface RowDef extends FieldDef {
  fromTemplate: boolean
}

export default function ClientPage(props: {
  t: T
  clientId: string
  config: AppConfig
  onChanged: () => void
  onDeleted: () => void
}): React.JSX.Element {
  const { t, config } = props
  const [client, setClient] = useState<Client | null>(null)
  const [pdfs, setPdfs] = useState<PdfInfo[]>([])
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [err, setErr] = useState<string | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [emailOpen, setEmailOpen] = useState(false)
  const [aiBusy, setAiBusy] = useState<string | null>(null)
  const [aiResult, setAiResult] = useState<{ values: Record<string, string> } | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(async () => {
    setErr(null)
    try {
      const c = await window.api.readClient(props.clientId)
      setClient(c)
      setPdfs(await window.api.listPdfs(props.clientId))
    } catch (e) {
      setErr(explainError((e as Error).message, t as never))
    }
  }, [props.clientId, t])

  useEffect(() => {
    void load()
  }, [load])

  // The visible rows = template fields (uniform across clients) + per-client extras.
  const rows: RowDef[] = useMemo(() => {
    if (!client) return []
    const templateRows = config.fieldTemplate.map((f) => ({ ...f, fromTemplate: true }))
    const extraRows = (client.extraFields ?? []).map((f) => ({ ...f, fromTemplate: false }))
    return [...templateRows, ...extraRows]
  }, [client, config.fieldTemplate])

  const scheduleSave = useCallback((next: Client) => {
    setClient(next)
    setStatus('saving')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      await window.api.writeClient(next)
      setStatus('saved')
      setTimeout(() => setStatus('idle'), 1200)
    }, 400)
  }, [])

  if (err) return <div className="banner">{err}</div>
  if (!client) return <div className="content-narrow muted">…</div>

  const setValue = (key: string, value: string): void => {
    scheduleSave({ ...client, fields: { ...client.fields, [key]: value } })
  }

  const addExtraField = (): void => {
    const base = 'feld'
    let i = 1
    let key = `${base}${i}`
    const used = new Set([...rows.map((r) => r.key)])
    while (used.has(key)) key = `${base}${++i}`
    const extraFields = [...(client.extraFields ?? []), { key, label: key }]
    scheduleSave({ ...client, extraFields, fields: { ...client.fields, [key]: '' } })
  }

  const renameExtra = (oldKey: string, label: string): void => {
    const extraFields = (client.extraFields ?? []).map((f) =>
      f.key === oldKey ? { ...f, label } : f
    )
    scheduleSave({ ...client, extraFields })
  }

  const removeExtra = (key: string): void => {
    const extraFields = (client.extraFields ?? []).filter((f) => f.key !== key)
    const fields = { ...client.fields }
    delete fields[key]
    scheduleSave({ ...client, extraFields, fields })
  }

  const doRename = async (): Promise<void> => {
    const n = renameValue.trim()
    if (!n) return
    const updated = await window.api.renameClient(client.id, n)
    setClient((c) => (c ? { ...c, name: updated.name } : c))
    setRenaming(false)
    props.onChanged()
  }

  const doDelete = async (): Promise<void> => {
    if (!confirm(t('deleteClientConfirm'))) return
    await window.api.deleteClient(client.id)
    props.onDeleted()
  }

  const addPdf = async (): Promise<void> => {
    const added = await window.api.addPdf(client.id)
    if (added) setPdfs(await window.api.listPdfs(client.id))
  }

  const extractAi = async (filename: string): Promise<void> => {
    setErr(null)
    setAiBusy(filename)
    try {
      const text = await window.api.extractPdfText(client.id, filename)
      const fieldDefs: FieldDef[] = rows.map((r) => ({ key: r.key, label: r.label }))
      const res = await window.api.aiExtract(text, fieldDefs)
      setAiResult(res)
    } catch (e) {
      setErr(explainError((e as Error).message, t as never))
    } finally {
      setAiBusy(null)
    }
  }

  const keyFields = config.fieldTemplate.slice(0, 3)

  return (
    <div className="content-narrow">
      {/* Header */}
      <div className="row" style={{ marginBottom: 4 }}>
        <h1 className="page-title">{client.name}</h1>
        <div className="spacer" />
        <span className={'status' + (status === 'saved' ? ' saved' : '')}>
          {status === 'saving' && t('saving')}
          {status === 'saved' && '✓ ' + t('saved')}
        </span>
      </div>
      <div className="row wrap" style={{ marginBottom: 16 }}>
        {keyFields.map((f) => (
          <span key={f.key} className="faint">
            {f.label}: {client.fields[f.key] || '—'}
          </span>
        ))}
      </div>
      <div className="row wrap" style={{ marginBottom: 18 }}>
        <button className="btn" onClick={() => {
          setRenameValue(client.name)
          setRenaming(true)
        }}>
          {t('rename')}
        </button>
        <button className="btn" onClick={() => window.api.openClientFolder(client.id)}>
          {t('openFolder')}
        </button>
        <button className="btn primary" onClick={() => setEmailOpen(true)}>
          ✉ {t('generateEmail')}
        </button>
        <div className="spacer" />
        <button className="btn danger" onClick={doDelete}>
          {t('delete')}
        </button>
      </div>

      {/* Notes */}
      <div className="panel">
        <h2>{t('notes')}</h2>
        <NotesEditor t={t} clientId={client.id} />
      </div>

      {/* Data table */}
      <div className="panel">
        <h2>{t('dataTable')}</h2>
        <table>
          <thead>
            <tr>
              <th style={{ width: '34%' }}>{t('field')}</th>
              <th>{t('value')}</th>
              <th style={{ width: 90 }} />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>
                  {r.fromTemplate ? (
                    <span>
                      {r.label} <span className="tag">{t('templateField')}</span>
                    </span>
                  ) : (
                    <input
                      value={r.label}
                      onChange={(e) => renameExtra(r.key, e.target.value)}
                    />
                  )}
                </td>
                <td>
                  <input
                    value={client.fields[r.key] ?? ''}
                    onChange={(e) => setValue(r.key, e.target.value)}
                  />
                </td>
                <td className="cell-actions">
                  {!r.fromTemplate && (
                    <button className="link" onClick={() => removeExtra(r.key)}>
                      {t('removeField')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 12 }}>
          <button className="btn" onClick={addExtraField}>
            + {t('addField')}
          </button>
        </div>
      </div>

      {/* PDF library */}
      <div className="panel">
        <h2>{t('pdfLibrary')}</h2>
        {pdfs.length === 0 ? (
          <div className="faint" style={{ marginBottom: 12 }}>
            {t('noPdfs')}
          </div>
        ) : (
          <table>
            <tbody>
              {pdfs.map((p) => (
                <tr key={p.filename}>
                  <td>📄 {p.filename}</td>
                  <td className="faint" style={{ width: 90 }}>
                    {(p.sizeBytes / 1024).toFixed(0)} KB
                  </td>
                  <td className="cell-actions">
                    <button
                      className="link"
                      onClick={() => window.api.openPdf(client.id, p.filename)}
                    >
                      {t('open')}
                    </button>
                    {config.ai.provider !== 'off' && (
                      <>
                        {'  '}
                        <button
                          className="link"
                          disabled={aiBusy === p.filename}
                          onClick={() => extractAi(p.filename)}
                        >
                          {aiBusy === p.filename ? t('extracting') : t('extractAi')}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div style={{ marginTop: 12 }}>
          <button className="btn" onClick={addPdf}>
            + {t('addPdf')}
          </button>
        </div>
      </div>

      {/* Rename modal */}
      {renaming && (
        <Modal title={t('rename')} onClose={() => setRenaming(false)}>
          <input
            autoFocus
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void doRename()}
            style={{ width: '100%', marginBottom: 14 }}
          />
          <div className="row">
            <div className="spacer" />
            <button className="btn" onClick={() => setRenaming(false)}>
              {t('cancel')}
            </button>
            <button className="btn primary" onClick={doRename}>
              {t('save')}
            </button>
          </div>
        </Modal>
      )}

      {/* AI review modal */}
      {aiResult && (
        <AiReviewModal
          t={t}
          rows={rows}
          client={client}
          values={aiResult.values}
          onClose={() => setAiResult(null)}
          onApply={(picked) => {
            scheduleSave({ ...client, fields: { ...client.fields, ...picked } })
            setAiResult(null)
          }}
        />
      )}

      {/* Email modal */}
      {emailOpen && (
        <EmailModal t={t} config={config} client={client} onClose={() => setEmailOpen(false)} />
      )}
    </div>
  )
}

// ---- AI review ----------------------------------------------------------

function AiReviewModal(props: {
  t: T
  rows: RowDef[]
  client: Client
  values: Record<string, string>
  onClose: () => void
  onApply: (picked: Record<string, string>) => void
}): React.JSX.Element {
  const { t } = props
  // Pre-check rows where the AI proposed a non-empty value that differs.
  const [picked, setPicked] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    for (const r of props.rows) {
      const v = props.values[r.key] ?? ''
      init[r.key] = v.trim() !== '' && v !== (props.client.fields[r.key] ?? '')
    }
    return init
  })

  const apply = (): void => {
    const out: Record<string, string> = {}
    for (const r of props.rows) {
      if (picked[r.key]) out[r.key] = props.values[r.key] ?? ''
    }
    props.onApply(out)
  }

  return (
    <Modal title={t('aiReviewTitle')} onClose={props.onClose}>
      <p className="muted">{t('aiReviewHelp')}</p>
      <table>
        <thead>
          <tr>
            <th style={{ width: 36 }} />
            <th>{t('field')}</th>
            <th>{t('current')}</th>
            <th>{t('proposed')}</th>
          </tr>
        </thead>
        <tbody>
          {props.rows.map((r) => {
            const proposed = props.values[r.key] ?? ''
            return (
              <tr key={r.key}>
                <td>
                  <input
                    type="checkbox"
                    checked={!!picked[r.key]}
                    disabled={proposed.trim() === ''}
                    onChange={(e) => setPicked((p) => ({ ...p, [r.key]: e.target.checked }))}
                  />
                </td>
                <td>{r.label}</td>
                <td className="faint">{props.client.fields[r.key] || '—'}</td>
                <td>{proposed || <span className="faint">—</span>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="row" style={{ marginTop: 16 }}>
        <div className="spacer" />
        <button className="btn" onClick={props.onClose}>
          {t('cancel')}
        </button>
        <button className="btn primary" onClick={apply}>
          {t('apply')}
        </button>
      </div>
    </Modal>
  )
}

// ---- Email generator ----------------------------------------------------

function fillTemplate(tpl: string, client: Client): string {
  const date = new Date().toLocaleDateString()
  return tpl.replace(/\{(\w+)\}/g, (_m, key: string) => {
    if (key === 'name') return client.name
    if (key === 'date') return date
    return client.fields[key] ?? ''
  })
}

function EmailModal(props: {
  t: T
  config: AppConfig
  client: Client
  onClose: () => void
}): React.JSX.Element {
  const { t, config, client } = props
  const templates = config.emailTemplates
  const [tplId, setTplId] = useState(templates[0]?.id ?? '')
  const [copied, setCopied] = useState(false)
  const tpl = templates.find((x) => x.id === tplId) ?? templates[0]

  const subject = tpl ? fillTemplate(tpl.subject, client) : ''
  const body = tpl ? fillTemplate(tpl.body, client) : ''
  const to = client.fields['email'] ?? ''

  const openMail = (): void => {
    const url =
      `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`
    window.open(url)
  }

  const copy = async (): Promise<void> => {
    await navigator.clipboard.writeText(`${subject}\n\n${body}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <Modal title={t('generateEmail')} onClose={props.onClose}>
      {templates.length > 1 && (
        <div style={{ marginBottom: 12 }}>
          <label className="field-label">{t('emailTemplate')}</label>
          <select value={tplId} onChange={(e) => setTplId(e.target.value)}>
            {templates.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <label className="field-label">{t('subject')}</label>
      <input readOnly value={subject} style={{ width: '100%', marginBottom: 12 }} />
      <label className="field-label">{t('body')}</label>
      <textarea readOnly value={body} style={{ minHeight: 160, marginBottom: 14 }} />
      <div className="row">
        <button className="btn" onClick={copy}>
          {copied ? '✓ ' + t('copied') : t('copyEmail')}
        </button>
        <div className="spacer" />
        <button className="btn" onClick={props.onClose}>
          {t('cancel')}
        </button>
        <button className="btn primary" onClick={openMail}>
          ✉ {t('generateEmail')}
        </button>
      </div>
    </Modal>
  )
}

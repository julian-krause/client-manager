import React, { useEffect, useState } from 'react'
import type { AppConfig, EmailTemplate, FieldDef } from '@shared/types'
import type { T } from '../i18n'

function uuid(): string {
  return globalThis.crypto.randomUUID()
}

function keyify(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '')
    .replace(/^(\d)/, '_$1')
}

export default function SettingsPage(props: {
  t: T
  config: AppConfig
  onSaveConfig: (c: AppConfig) => Promise<AppConfig>
}): React.JSX.Element {
  const { t } = props
  const [draft, setDraft] = useState<AppConfig>(props.config)
  const [savedFlash, setSavedFlash] = useState(false)

  useEffect(() => setDraft(props.config), [props.config])

  const save = async (): Promise<void> => {
    await props.onSaveConfig(draft)
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 1500)
  }

  // --- field template ---
  const setTemplate = (fieldTemplate: FieldDef[]): void => setDraft({ ...draft, fieldTemplate })
  const addTemplateField = (): void =>
    setTemplate([...draft.fieldTemplate, { key: `feld${draft.fieldTemplate.length + 1}`, label: '' }])
  const updateTemplateField = (i: number, patch: Partial<FieldDef>): void =>
    setTemplate(draft.fieldTemplate.map((f, idx) => (idx === i ? { ...f, ...patch } : f)))
  const removeTemplateField = (i: number): void =>
    setTemplate(draft.fieldTemplate.filter((_, idx) => idx !== i))

  // --- email templates ---
  const setTemplates = (emailTemplates: EmailTemplate[]): void =>
    setDraft({ ...draft, emailTemplates })
  const addEmailTemplate = (): void =>
    setTemplates([
      ...draft.emailTemplates,
      { id: uuid(), name: 'Neu', subject: '', body: '' }
    ])
  const updateEmailTemplate = (id: string, patch: Partial<EmailTemplate>): void =>
    setTemplates(draft.emailTemplates.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  const removeEmailTemplate = (id: string): void =>
    setTemplates(draft.emailTemplates.filter((x) => x.id !== id))

  return (
    <div className="content-narrow">
      <h1 className="page-title">{t('settings')}</h1>

      {/* General */}
      <div className="panel">
        <h2>{t('general')}</h2>
        <div className="row wrap">
          <div>
            <label className="field-label">{t('language')}</label>
            <select
              value={draft.lang}
              onChange={(e) => setDraft({ ...draft, lang: e.target.value as AppConfig['lang'] })}
            >
              <option value="de">{t('german')}</option>
              <option value="en">{t('english')}</option>
            </select>
          </div>
          <div>
            <label className="field-label">{t('theme')}</label>
            <select
              value={draft.theme}
              onChange={(e) =>
                setDraft({ ...draft, theme: e.target.value as AppConfig['theme'] })
              }
            >
              <option value="dark">{t('dark')}</option>
              <option value="light">{t('light')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Field template */}
      <div className="panel">
        <h2>{t('fieldTemplateTitle')}</h2>
        <p className="faint" style={{ marginTop: 0 }}>
          {t('fieldTemplateHelp')}
        </p>
        <table>
          <thead>
            <tr>
              <th>{t('label')}</th>
              <th style={{ width: '30%' }}>{t('key')}</th>
              <th style={{ width: 90 }} />
            </tr>
          </thead>
          <tbody>
            {draft.fieldTemplate.map((f, i) => (
              <tr key={i}>
                <td>
                  <input
                    value={f.label}
                    onChange={(e) => updateTemplateField(i, { label: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    value={f.key}
                    onChange={(e) => updateTemplateField(i, { key: keyify(e.target.value) })}
                  />
                </td>
                <td className="cell-actions">
                  <button className="link" onClick={() => removeTemplateField(i)}>
                    {t('removeField')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 12 }}>
          <button className="btn" onClick={addTemplateField}>
            + {t('addField')}
          </button>
        </div>
      </div>

      {/* Email templates */}
      <div className="panel">
        <h2>{t('emailTemplates')}</h2>
        <p className="faint" style={{ marginTop: 0 }}>
          {t('placeholdersHelp')}
        </p>
        {draft.emailTemplates.map((tpl) => (
          <div
            key={tpl.id}
            style={{
              borderTop: '1px solid var(--border)',
              paddingTop: 12,
              marginTop: 12
            }}
          >
            <div className="row" style={{ marginBottom: 8 }}>
              <input
                placeholder={t('templateName')}
                value={tpl.name}
                onChange={(e) => updateEmailTemplate(tpl.id, { name: e.target.value })}
                style={{ width: 220 }}
              />
              <div className="spacer" />
              <button className="link" onClick={() => removeEmailTemplate(tpl.id)}>
                {t('removeField')}
              </button>
            </div>
            <label className="field-label">{t('subject')}</label>
            <input
              value={tpl.subject}
              onChange={(e) => updateEmailTemplate(tpl.id, { subject: e.target.value })}
              style={{ width: '100%', marginBottom: 8 }}
            />
            <label className="field-label">{t('body')}</label>
            <textarea
              value={tpl.body}
              onChange={(e) => updateEmailTemplate(tpl.id, { body: e.target.value })}
              style={{ minHeight: 120 }}
            />
          </div>
        ))}
        <div style={{ marginTop: 12 }}>
          <button className="btn" onClick={addEmailTemplate}>
            + {t('addTemplate')}
          </button>
        </div>
      </div>

      {/* AI */}
      <div className="panel">
        <h2>{t('aiTitle')}</h2>
        <div className="banner">{t('aiHelp')}</div>
        <div className="row wrap">
          <div style={{ minWidth: 200 }}>
            <label className="field-label">{t('provider')}</label>
            <select
              value={draft.ai.provider}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  ai: { ...draft.ai, provider: e.target.value as AppConfig['ai']['provider'] }
                })
              }
            >
              <option value="off">{t('off')}</option>
              <option value="api">{t('hostedApi')}</option>
              <option value="local">{t('localOllama')}</option>
            </select>
          </div>
        </div>

        {draft.ai.provider === 'api' && (
          <div className="row wrap" style={{ marginTop: 12, alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <label className="field-label">{t('apiKey')}</label>
              <input
                type="password"
                placeholder="sk-ant-..."
                value={draft.ai.apiKey}
                onChange={(e) =>
                  setDraft({ ...draft, ai: { ...draft.ai, apiKey: e.target.value } })
                }
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ width: 240 }}>
              <label className="field-label">{t('model')}</label>
              <input
                value={draft.ai.model}
                onChange={(e) =>
                  setDraft({ ...draft, ai: { ...draft.ai, model: e.target.value } })
                }
              />
            </div>
          </div>
        )}

        {draft.ai.provider === 'local' && (
          <div className="row wrap" style={{ marginTop: 12 }}>
            <div style={{ flex: 1, minWidth: 240 }}>
              <label className="field-label">{t('localUrl')}</label>
              <input
                value={draft.ai.localUrl}
                onChange={(e) =>
                  setDraft({ ...draft, ai: { ...draft.ai, localUrl: e.target.value } })
                }
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ width: 240 }}>
              <label className="field-label">{t('localModel')}</label>
              <input
                value={draft.ai.localModel}
                onChange={(e) =>
                  setDraft({ ...draft, ai: { ...draft.ai, localModel: e.target.value } })
                }
              />
            </div>
          </div>
        )}
      </div>

      <div className="row">
        <div className="spacer" />
        <span className={'status' + (savedFlash ? ' saved' : '')} style={{ marginRight: 12 }}>
          {savedFlash && '✓ ' + t('saved')}
        </span>
        <button className="btn primary" onClick={save}>
          {t('save')}
        </button>
      </div>
    </div>
  )
}

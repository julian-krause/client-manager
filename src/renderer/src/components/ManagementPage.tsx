import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { ActivityDef, AppConfig, ClientMeta, MonthData, TimeEntry } from '@shared/types'
import type { T } from '../i18n'

function fmtDuration(totalMin: number, lang: string): string {
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  const hLabel = lang === 'de' ? 'Std' : 'h'
  if (h === 0) return `${m} min`
  if (m === 0) return `${h} ${hLabel}`
  return `${h} ${hLabel} ${m} min`
}

function uuid(): string {
  return globalThis.crypto.randomUUID()
}

export default function ManagementPage(props: {
  t: T
  clients: ClientMeta[]
  config: AppConfig
  onSaveConfig: (c: AppConfig) => Promise<AppConfig>
}): React.JSX.Element {
  const { t, config, clients } = props
  const lang = config.lang

  const [period, setPeriod] = useState<string>('active')
  const [archives, setArchives] = useState<string[]>([])
  const [month, setMonth] = useState<MonthData | null>(null)

  // add-entry form state
  const [clientId, setClientId] = useState('')
  const [activityId, setActivityId] = useState(config.activities[0]?.id ?? '')
  const [minutes, setMinutes] = useState<number>(config.activities[0]?.minutes ?? 0)
  const [overridden, setOverridden] = useState(false)
  const [note, setNote] = useState('')

  const loadMonth = useCallback(async (p: string) => {
    const data = p === 'active' ? await window.api.readActiveMonth() : await window.api.readArchive(p)
    setMonth(data)
  }, [])

  useEffect(() => {
    void (async () => {
      setArchives(await window.api.listArchives())
      await loadMonth(period)
    })()
  }, [period, loadMonth])

  // when activity changes, auto-fill minutes (unless user already overrode)
  const onActivityChange = (id: string): void => {
    setActivityId(id)
    const a = config.activities.find((x) => x.id === id)
    if (a && !overridden) setMinutes(a.minutes)
  }

  const onMinutesChange = (v: number): void => {
    setMinutes(v)
    const a = config.activities.find((x) => x.id === activityId)
    setOverridden(!!a && v !== a.minutes)
  }

  const addEntry = async (): Promise<void> => {
    if (!clientId) {
      alert(t('selectClientFirst'))
      return
    }
    const activity = config.activities.find((x) => x.id === activityId)
    const cl = clients.find((c) => c.id === clientId)
    const data = await window.api.addTimeEntry({
      clientId,
      clientName: cl?.name ?? '',
      activity: activity?.name ?? '',
      minutes,
      minutesOverridden: overridden,
      note: note.trim()
    })
    setMonth(data)
    setNote('')
    setOverridden(false)
    const a = config.activities.find((x) => x.id === activityId)
    if (a) setMinutes(a.minutes)
  }

  const updateEntry = async (e: TimeEntry): Promise<void> => {
    setMonth(await window.api.updateTimeEntry(e))
  }
  const deleteEntry = async (id: string): Promise<void> => {
    setMonth(await window.api.deleteTimeEntry(id))
  }

  const exportCsv = async (): Promise<void> => {
    await window.api.exportMonthCsv(period)
  }

  // --- activity catalog editing ---
  const saveActivities = async (activities: ActivityDef[]): Promise<void> => {
    await props.onSaveConfig({ ...config, activities })
  }
  const addActivity = (): void => {
    void saveActivities([...config.activities, { id: uuid(), name: '', minutes: 15 }])
  }
  const updateActivity = (id: string, patch: Partial<ActivityDef>): void => {
    void saveActivities(config.activities.map((a) => (a.id === id ? { ...a, ...patch } : a)))
  }
  const removeActivity = (id: string): void => {
    void saveActivities(config.activities.filter((a) => a.id !== id))
  }

  const entries = useMemo(
    () => (month ? [...month.entries].sort((a, b) => b.timestamp.localeCompare(a.timestamp)) : []),
    [month]
  )

  const summary = useMemo(() => {
    const byClient: Record<string, { count: number; min: number }> = {}
    const byActivity: Record<string, { count: number; min: number }> = {}
    let total = 0
    for (const e of month?.entries ?? []) {
      total += e.minutes
      const c = (byClient[e.clientName] ??= { count: 0, min: 0 })
      c.count++
      c.min += e.minutes
      const a = (byActivity[e.activity] ??= { count: 0, min: 0 })
      a.count++
      a.min += e.minutes
    }
    return { total, byClient, byActivity }
  }, [month])

  const readOnly = month?.readOnly ?? false

  return (
    <div className="content-narrow">
      <h1 className="page-title">{t('management')}</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        {t('timeTracking')}
      </p>

      {/* Period selector */}
      <div className="panel">
        <div className="row wrap">
          <div>
            <label className="field-label">{t('period')}</label>
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="active">{t('currentMonth')}</option>
              {archives.length > 0 && <optgroup label={t('archive')} />}
              {archives.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="spacer" />
          <button className="btn" onClick={exportCsv}>
            ⬇ {t('exportCsv')}
          </button>
        </div>
        {readOnly && (
          <div className="faint" style={{ marginTop: 8 }}>
            🔒 {t('readOnlyNote')}
          </div>
        )}
      </div>

      {/* Add entry (only for current month) */}
      {!readOnly && (
        <div className="panel">
          <h2>{t('addEntry')}</h2>
          <div className="row wrap">
            <div style={{ minWidth: 180 }}>
              <label className="field-label">{t('client')}</label>
              <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                <option value="">—</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ minWidth: 180 }}>
              <label className="field-label">{t('activity')}</label>
              <select value={activityId} onChange={(e) => onActivityChange(e.target.value)}>
                {config.activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name || '—'}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ width: 110 }}>
              <label className="field-label">{t('minutes')}</label>
              <input
                type="number"
                min={0}
                value={minutes}
                onChange={(e) => onMinutesChange(Number(e.target.value))}
              />
            </div>
            <div style={{ flex: 1, minWidth: 180 }}>
              <label className="field-label">{t('note')}</label>
              <input value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <button className="btn primary" onClick={addEntry}>
              + {t('add')}
            </button>
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="panel">
        <h2>{t('summary')}</h2>
        <div className="cards">
          <div className="card">
            <div className="faint">{t('total')}</div>
            <div className="big">{fmtDuration(summary.total, lang)}</div>
          </div>
        </div>
        <div className="row wrap" style={{ alignItems: 'flex-start', marginTop: 14, gap: 24 }}>
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="faint" style={{ marginBottom: 6 }}>
              {t('perClient')}
            </div>
            <table>
              <tbody>
                {Object.entries(summary.byClient).map(([name, v]) => (
                  <tr key={name}>
                    <td>{name || '—'}</td>
                    <td className="faint" style={{ width: 60 }}>
                      ×{v.count}
                    </td>
                    <td style={{ width: 110, textAlign: 'right' }}>
                      {fmtDuration(v.min, lang)}
                    </td>
                  </tr>
                ))}
                {Object.keys(summary.byClient).length === 0 && (
                  <tr>
                    <td className="faint">—</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="faint" style={{ marginBottom: 6 }}>
              {t('perActivity')}
            </div>
            <table>
              <tbody>
                {Object.entries(summary.byActivity).map(([name, v]) => (
                  <tr key={name}>
                    <td>{name || '—'}</td>
                    <td className="faint" style={{ width: 60 }}>
                      ×{v.count}
                    </td>
                    <td style={{ width: 110, textAlign: 'right' }}>
                      {fmtDuration(v.min, lang)}
                    </td>
                  </tr>
                ))}
                {Object.keys(summary.byActivity).length === 0 && (
                  <tr>
                    <td className="faint">—</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Entries */}
      <div className="panel">
        <h2>{t('entries')}</h2>
        {entries.length === 0 ? (
          <div className="empty">{t('noEntries')}</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ width: 150 }}>{t('date')}</th>
                <th>{t('client')}</th>
                <th>{t('activity')}</th>
                <th style={{ width: 90 }}>{t('minutes')}</th>
                <th>{t('note')}</th>
                {!readOnly && <th style={{ width: 70 }} />}
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="faint">
                    {new Date(e.timestamp).toLocaleDateString()}{' '}
                    {new Date(e.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </td>
                  <td>{e.clientName || '—'}</td>
                  <td>{e.activity || '—'}</td>
                  <td>
                    {readOnly ? (
                      <>
                        {e.minutes}
                        {e.minutesOverridden && <span className="tag">{t('overridden')}</span>}
                      </>
                    ) : (
                      <input
                        type="number"
                        min={0}
                        value={e.minutes}
                        onChange={(ev) =>
                          void updateEntry({
                            ...e,
                            minutes: Number(ev.target.value),
                            minutesOverridden: true
                          })
                        }
                      />
                    )}
                  </td>
                  <td>
                    {readOnly ? (
                      e.note
                    ) : (
                      <input
                        value={e.note}
                        onChange={(ev) => void updateEntry({ ...e, note: ev.target.value })}
                      />
                    )}
                  </td>
                  {!readOnly && (
                    <td className="cell-actions">
                      <button className="link" onClick={() => void deleteEntry(e.id)}>
                        {t('delete')}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Activity catalog */}
      <div className="panel">
        <h2>{t('activityCatalog')}</h2>
        <table>
          <thead>
            <tr>
              <th>{t('activity')}</th>
              <th style={{ width: 120 }}>{t('minutes')}</th>
              <th style={{ width: 90 }} />
            </tr>
          </thead>
          <tbody>
            {config.activities.map((a) => (
              <tr key={a.id}>
                <td>
                  <input
                    value={a.name}
                    onChange={(e) => updateActivity(a.id, { name: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    value={a.minutes}
                    onChange={(e) => updateActivity(a.id, { minutes: Number(e.target.value) })}
                  />
                </td>
                <td className="cell-actions">
                  <button className="link" onClick={() => removeActivity(a.id)}>
                    {t('removeField')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 12 }}>
          <button className="btn" onClick={addActivity}>
            + {t('addActivity')}
          </button>
        </div>
      </div>
    </div>
  )
}

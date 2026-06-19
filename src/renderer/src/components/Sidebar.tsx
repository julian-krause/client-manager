import React, { useState } from 'react'
import type { ClientMeta } from '@shared/types'
import type { T } from '../i18n'

type View = { kind: 'management' } | { kind: 'settings' } | { kind: 'client'; id: string }

export default function Sidebar(props: {
  t: T
  collapsed: boolean
  clients: ClientMeta[]
  view: View
  onSelectManagement: () => void
  onSelectSettings: () => void
  onSelectClient: (id: string) => void
  onCreateClient: (name: string) => void
}): React.JSX.Element {
  const { t } = props
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')

  const submit = (): void => {
    const n = name.trim()
    if (n) props.onCreateClient(n)
    setName('')
    setAdding(false)
  }

  return (
    <div className={'sidebar' + (props.collapsed ? ' collapsed' : '')}>
      <div className="sidebar-head">
        <span>Client Manager</span>
      </div>
      <div className="sidebar-scroll">
        <div
          className={'nav-item' + (props.view.kind === 'management' ? ' active' : '')}
          onClick={props.onSelectManagement}
        >
          📊 {t('management')}
        </div>
        <div
          className={'nav-item' + (props.view.kind === 'settings' ? ' active' : '')}
          onClick={props.onSelectSettings}
        >
          ⚙️ {t('settings')}
        </div>

        <div className="nav-section">
          <span>{t('clients')}</span>
          <span className="add-btn" title={t('newClient')} onClick={() => setAdding(true)}>
            +
          </span>
        </div>

        {adding && (
          <div className="nav-child" style={{ padding: '4px 10px' }}>
            <input
              autoFocus
              placeholder={t('newClient')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit()
                if (e.key === 'Escape') {
                  setAdding(false)
                  setName('')
                }
              }}
              onBlur={submit}
              style={{ width: '100%' }}
            />
          </div>
        )}

        {props.clients.length === 0 && !adding && (
          <div className="nav-child faint" style={{ padding: '8px 10px' }}>
            {t('noClients')}
          </div>
        )}

        {props.clients.map((c) => (
          <div
            key={c.id}
            className={
              'nav-item nav-child' +
              (props.view.kind === 'client' && props.view.id === c.id ? ' active' : '')
            }
            title={c.name}
            onClick={() => props.onSelectClient(c.id)}
          >
            📁 {c.name}
          </div>
        ))}
      </div>
    </div>
  )
}

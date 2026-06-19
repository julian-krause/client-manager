import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { AppConfig, ClientMeta } from '@shared/types'
import { makeT } from './i18n'
import Sidebar from './components/Sidebar'
import ClientPage from './components/ClientPage'
import ManagementPage from './components/ManagementPage'
import SettingsPage from './components/SettingsPage'

type View =
  | { kind: 'management' }
  | { kind: 'settings' }
  | { kind: 'client'; id: string }

export default function App(): React.JSX.Element {
  const [vault, setVault] = useState<string | null | undefined>(undefined)
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [clients, setClients] = useState<ClientMeta[]>([])
  const [view, setView] = useState<View>({ kind: 'management' })
  const [collapsed, setCollapsed] = useState(false)

  const t = useMemo(() => makeT(config?.lang ?? 'de'), [config?.lang])

  const refreshClients = useCallback(async () => {
    setClients(await window.api.listClients())
  }, [])

  const loadAll = useCallback(async () => {
    const cfg = await window.api.readConfig()
    setConfig(cfg)
    await refreshClients()
  }, [refreshClients])

  useEffect(() => {
    void (async () => {
      const p = await window.api.getVaultPath()
      setVault(p)
      if (p) await loadAll()
    })()
  }, [loadAll])

  // apply theme to <body>
  useEffect(() => {
    const theme = config?.theme ?? 'dark'
    document.body.classList.remove('theme-dark', 'theme-light')
    document.body.classList.add(theme === 'light' ? 'theme-light' : 'theme-dark')
    document.documentElement.lang = config?.lang ?? 'de'
  }, [config?.theme, config?.lang])

  const chooseVault = useCallback(async () => {
    const p = await window.api.chooseVault()
    if (p) {
      setVault(p)
      await loadAll()
    }
  }, [loadAll])

  const onSaveConfig = useCallback(async (next: AppConfig) => {
    const saved = await window.api.writeConfig(next)
    setConfig(saved)
    return saved
  }, [])

  const createClient = useCallback(
    async (name: string) => {
      const c = await window.api.createClient(name)
      await refreshClients()
      setView({ kind: 'client', id: c.id })
    },
    [refreshClients]
  )

  if (vault === undefined) {
    return <div className="theme-dark" style={{ padding: 40 }} />
  }

  // First-run: no vault chosen yet.
  if (vault === null || !config) {
    return (
      <div className="welcome">
        <h1>{t('welcomeTitle')}</h1>
        <div className="panel">
          <p className="muted">{t('welcomeBody')}</p>
          <button className="btn primary" onClick={chooseVault}>
            {t('chooseVault')}
          </button>
        </div>
      </div>
    )
  }

  const vaultName = vault.split(/[\\/]/).filter(Boolean).pop() ?? vault

  return (
    <div className="app">
      <Sidebar
        t={t}
        collapsed={collapsed}
        clients={clients}
        view={view}
        onSelectManagement={() => setView({ kind: 'management' })}
        onSelectSettings={() => setView({ kind: 'settings' })}
        onSelectClient={(id) => setView({ kind: 'client', id })}
        onCreateClient={createClient}
      />
      <div className="main">
        <div className="topbar">
          <button
            className="icon-btn"
            title={collapsed ? t('expand') : t('collapse')}
            onClick={() => setCollapsed((c) => !c)}
          >
            ☰
          </button>
          <span className="vault-name" title={vault}>
            {vaultName}
          </span>
        </div>
        <div className="content">
          {view.kind === 'management' && (
            <ManagementPage t={t} clients={clients} config={config} onSaveConfig={onSaveConfig} />
          )}
          {view.kind === 'settings' && (
            <SettingsPage t={t} config={config} onSaveConfig={onSaveConfig} />
          )}
          {view.kind === 'client' && (
            <ClientPage
              key={view.id}
              t={t}
              clientId={view.id}
              config={config}
              onChanged={refreshClients}
              onDeleted={() => {
                setView({ kind: 'management' })
                void refreshClients()
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}

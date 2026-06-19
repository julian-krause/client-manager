import { app } from 'electron'
import { promises as fs } from 'fs'
import { existsSync } from 'fs'
import path from 'path'
import type { AppConfig } from '../shared/types'
import { defaultConfig, CONFIG_VERSION } from '../shared/defaults'

/**
 * The chosen vault path is persisted in Electron's userData folder (a tiny
 * pointer file), so the app remembers where the user's data lives. Everything
 * else lives inside the vault itself.
 */
function pointerFile(): string {
  return path.join(app.getPath('userData'), 'vault-location.json')
}

let cachedVaultPath: string | null = null

export async function getVaultPath(): Promise<string | null> {
  if (cachedVaultPath) return cachedVaultPath
  try {
    const raw = await fs.readFile(pointerFile(), 'utf-8')
    const parsed = JSON.parse(raw) as { vaultPath?: string }
    if (parsed.vaultPath && existsSync(parsed.vaultPath)) {
      cachedVaultPath = parsed.vaultPath
      return cachedVaultPath
    }
  } catch {
    // no pointer yet
  }
  return null
}

export async function setVaultPath(p: string): Promise<void> {
  cachedVaultPath = p
  await fs.mkdir(path.dirname(pointerFile()), { recursive: true })
  await writeJsonAtomic(pointerFile(), { vaultPath: p })
}

export async function requireVault(): Promise<string> {
  const p = await getVaultPath()
  if (!p) throw new Error('NO_VAULT')
  return p
}

// ---- path helpers -------------------------------------------------------

export const clientsDir = (vault: string): string => path.join(vault, 'clients')
export const timeDir = (vault: string): string => path.join(vault, 'time-tracking')
export const archiveDir = (vault: string): string => path.join(timeDir(vault), 'archive')
export const configPath = (vault: string): string => path.join(vault, 'config.json')

// ---- atomic JSON i/o ----------------------------------------------------

/** Write JSON to a temp file then rename over the target, so a crash mid-write
 *  cannot corrupt the existing file. */
export async function writeJsonAtomic(file: string, data: unknown): Promise<void> {
  const dir = path.dirname(file)
  await fs.mkdir(dir, { recursive: true })
  const tmp = path.join(dir, `.${path.basename(file)}.${process.pid}.tmp`)
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf-8')
  await fs.rename(tmp, file)
}

export async function writeTextAtomic(file: string, text: string): Promise<void> {
  const dir = path.dirname(file)
  await fs.mkdir(dir, { recursive: true })
  const tmp = path.join(dir, `.${path.basename(file)}.${process.pid}.tmp`)
  await fs.writeFile(tmp, text, 'utf-8')
  await fs.rename(tmp, file)
}

export async function readJson<T>(file: string): Promise<T> {
  const raw = await fs.readFile(file, 'utf-8')
  try {
    return JSON.parse(raw) as T
  } catch (e) {
    throw new Error(`CORRUPT_JSON:${file}`)
  }
}

// ---- vault initialization + config -------------------------------------

export async function initVault(vault: string): Promise<void> {
  await fs.mkdir(clientsDir(vault), { recursive: true })
  await fs.mkdir(archiveDir(vault), { recursive: true })
  if (!existsSync(configPath(vault))) {
    await writeJsonAtomic(configPath(vault), defaultConfig())
  }
}

export async function readConfig(): Promise<AppConfig> {
  const vault = await requireVault()
  if (!existsSync(configPath(vault))) {
    const cfg = defaultConfig()
    await writeJsonAtomic(configPath(vault), cfg)
    return cfg
  }
  const cfg = await readJson<AppConfig>(configPath(vault))
  return migrateConfig(cfg)
}

export async function writeConfig(config: AppConfig): Promise<AppConfig> {
  const vault = await requireVault()
  const merged = migrateConfig(config)
  await writeJsonAtomic(configPath(vault), merged)
  return merged
}

/** Fill in any missing fields so older/partial configs still load. */
function migrateConfig(cfg: Partial<AppConfig>): AppConfig {
  const base = defaultConfig()
  return {
    version: CONFIG_VERSION,
    lang: cfg.lang ?? base.lang,
    theme: cfg.theme ?? base.theme,
    fieldTemplate: cfg.fieldTemplate ?? base.fieldTemplate,
    activities: cfg.activities ?? base.activities,
    emailTemplates: cfg.emailTemplates ?? base.emailTemplates,
    ai: { ...base.ai, ...(cfg.ai ?? {}) }
  }
}

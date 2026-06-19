import { promises as fs } from 'fs'
import { existsSync } from 'fs'
import path from 'path'
import { dialog, BrowserWindow } from 'electron'
import type { MonthData, TimeEntry } from '../shared/types'
import { uuid } from '../shared/defaults'
import {
  requireVault,
  timeDir,
  archiveDir,
  readJson,
  writeJsonAtomic
} from './vault'

const ACTIVE = 'active.json'

function currentPeriod(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

function activeFile(vault: string): string {
  return path.join(timeDir(vault), ACTIVE)
}

function archiveFile(vault: string, period: string): string {
  return path.join(archiveDir(vault), `${period}.json`)
}

async function loadActive(vault: string): Promise<MonthData> {
  const file = activeFile(vault)
  if (!existsSync(file)) {
    const fresh: MonthData = { period: currentPeriod(), entries: [], readOnly: false }
    await writeJsonAtomic(file, fresh)
    return fresh
  }
  const data = await readJson<MonthData>(file)
  if (!Array.isArray(data.entries)) data.entries = []
  if (!data.period) data.period = currentPeriod()
  data.readOnly = false
  return data
}

/**
 * Monthly rollover. Runs on launch and before any active-month read/write.
 * If the stored month differs from the current calendar month, the old
 * active.json is MOVED into archive/<YYYY-MM>.json (never deleted) and a fresh
 * empty active.json is created for the new month.
 */
export async function rolloverIfNeeded(): Promise<void> {
  const vault = await requireVault()
  await fs.mkdir(archiveDir(vault), { recursive: true })
  const file = activeFile(vault)
  if (!existsSync(file)) {
    await writeJsonAtomic(file, { period: currentPeriod(), entries: [], readOnly: false })
    return
  }
  const data = await readJson<MonthData>(file)
  const now = currentPeriod()
  if (data.period && data.period !== now) {
    const dest = archiveFile(vault, data.period)
    // If an archive for that month already exists, merge rather than overwrite.
    if (existsSync(dest)) {
      const existing = await readJson<MonthData>(dest)
      const merged: MonthData = {
        period: data.period,
        readOnly: true,
        entries: [...(existing.entries ?? []), ...(data.entries ?? [])]
      }
      await writeJsonAtomic(dest, merged)
    } else {
      await writeJsonAtomic(dest, { ...data, readOnly: true })
    }
    await writeJsonAtomic(file, { period: now, entries: [], readOnly: false })
  }
}

export async function readActiveMonth(): Promise<MonthData> {
  await rolloverIfNeeded()
  const vault = await requireVault()
  return loadActive(vault)
}

export async function listArchives(): Promise<string[]> {
  const vault = await requireVault()
  const dir = archiveDir(vault)
  if (!existsSync(dir)) return []
  const entries = await fs.readdir(dir)
  return entries
    .filter((f) => /^\d{4}-\d{2}\.json$/.test(f))
    .map((f) => f.replace(/\.json$/, ''))
    .sort()
    .reverse()
}

export async function readArchive(period: string): Promise<MonthData> {
  const vault = await requireVault()
  const file = archiveFile(vault, period)
  if (!existsSync(file)) throw new Error('ARCHIVE_NOT_FOUND')
  const data = await readJson<MonthData>(file)
  if (!Array.isArray(data.entries)) data.entries = []
  data.readOnly = true
  data.period = period
  return data
}

async function saveActive(data: MonthData): Promise<MonthData> {
  const vault = await requireVault()
  await writeJsonAtomic(activeFile(vault), data)
  return data
}

export async function addTimeEntry(
  partial: Omit<TimeEntry, 'id' | 'timestamp'>
): Promise<MonthData> {
  await rolloverIfNeeded()
  const vault = await requireVault()
  const data = await loadActive(vault)
  const entry: TimeEntry = {
    ...partial,
    id: uuid(),
    timestamp: new Date().toISOString()
  }
  data.entries.push(entry)
  return saveActive(data)
}

export async function updateTimeEntry(entry: TimeEntry): Promise<MonthData> {
  await rolloverIfNeeded()
  const vault = await requireVault()
  const data = await loadActive(vault)
  const idx = data.entries.findIndex((e) => e.id === entry.id)
  if (idx === -1) throw new Error('ENTRY_NOT_FOUND')
  data.entries[idx] = entry
  return saveActive(data)
}

export async function deleteTimeEntry(entryId: string): Promise<MonthData> {
  await rolloverIfNeeded()
  const vault = await requireVault()
  const data = await loadActive(vault)
  data.entries = data.entries.filter((e) => e.id !== entryId)
  return saveActive(data)
}

// ---- CSV export ---------------------------------------------------------

function csvCell(v: string | number): string {
  const s = String(v)
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

function toCsv(data: MonthData): string {
  const header = ['Datum', 'Uhrzeit', 'Mandant', 'Tätigkeit', 'Minuten', 'Überschrieben', 'Notiz']
  const rows = data.entries
    .slice()
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .map((e) => {
      const d = new Date(e.timestamp)
      return [
        d.toLocaleDateString(),
        d.toLocaleTimeString(),
        e.clientName,
        e.activity,
        e.minutes,
        e.minutesOverridden ? 'ja' : 'nein',
        e.note ?? ''
      ].map(csvCell)
    })
  const total = data.entries.reduce((s, e) => s + e.minutes, 0)
  const summary = ['', '', '', 'GESAMT', total, '', ''].map(csvCell)
  return [header.map(csvCell).join(','), ...rows.map((r) => r.join(',')), summary.join(',')].join(
    '\r\n'
  )
}

export async function exportMonthCsv(period: string): Promise<{ saved: boolean; path?: string }> {
  const data = period === 'active' ? await readActiveMonth() : await readArchive(period)
  const csv = '\uFEFF' + toCsv(data) // BOM so Excel reads UTF-8 correctly
  const win = BrowserWindow.getFocusedWindow() ?? undefined
  const result = await dialog.showSaveDialog(win!, {
    title: 'Zeiterfassung exportieren',
    defaultPath: `zeiterfassung-${data.period}.csv`,
    filters: [{ name: 'CSV', extensions: ['csv'] }]
  })
  if (result.canceled || !result.filePath) return { saved: false }
  await fs.writeFile(result.filePath, csv, 'utf-8')
  return { saved: true, path: result.filePath }
}

import { promises as fs } from 'fs'
import { existsSync } from 'fs'
import path from 'path'
import { shell } from 'electron'
import type { Client, ClientMeta, FieldDef } from '../shared/types'
import { slugify, uuid } from '../shared/defaults'
import {
  requireVault,
  clientsDir,
  readConfig,
  readJson,
  writeJsonAtomic,
  writeTextAtomic
} from './vault'

const CLIENT_JSON = 'client.json'
const NOTES_MD = 'notes.md'
const PDFS = 'pdfs'

function clientDirById(vault: string, slug: string): string {
  return path.join(clientsDir(vault), slug)
}

/** Find a client folder by its id by scanning client.json files. */
async function findClientDir(id: string): Promise<{ vault: string; dir: string; slug: string }> {
  const vault = await requireVault()
  const root = clientsDir(vault)
  if (!existsSync(root)) throw new Error('CLIENT_NOT_FOUND')
  const entries = await fs.readdir(root, { withFileTypes: true })
  for (const e of entries) {
    if (!e.isDirectory()) continue
    const file = path.join(root, e.name, CLIENT_JSON)
    if (!existsSync(file)) continue
    try {
      const c = await readJson<Client>(file)
      if (c.id === id) return { vault, dir: path.join(root, e.name), slug: e.name }
    } catch {
      // skip corrupt folder
    }
  }
  throw new Error('CLIENT_NOT_FOUND')
}

export async function listClients(): Promise<ClientMeta[]> {
  const vault = await requireVault()
  const root = clientsDir(vault)
  if (!existsSync(root)) return []
  const entries = await fs.readdir(root, { withFileTypes: true })
  const out: ClientMeta[] = []
  for (const e of entries) {
    if (!e.isDirectory()) continue
    const file = path.join(root, e.name, CLIENT_JSON)
    if (!existsSync(file)) continue
    try {
      const c = await readJson<Client>(file)
      out.push({ id: c.id, name: c.name, slug: e.name, createdAt: c.createdAt })
    } catch {
      // ignore corrupt entries in the list rather than failing entirely
    }
  }
  out.sort((a, b) => a.name.localeCompare(b.name))
  return out
}

async function uniqueSlug(vault: string, name: string): Promise<string> {
  const root = clientsDir(vault)
  await fs.mkdir(root, { recursive: true })
  const base = slugify(name)
  let slug = base
  let n = 2
  while (existsSync(path.join(root, slug))) {
    slug = `${base}-${n++}`
  }
  return slug
}

export async function createClient(name: string): Promise<Client> {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('EMPTY_NAME')
  const vault = await requireVault()
  const config = await readConfig()
  const slug = await uniqueSlug(vault, trimmed)
  const dir = clientDirById(vault, slug)

  await fs.mkdir(path.join(dir, PDFS), { recursive: true })

  const fields: Record<string, string> = {}
  for (const f of config.fieldTemplate) fields[f.key] = ''

  const client: Client = {
    id: uuid(),
    name: trimmed,
    slug,
    createdAt: new Date().toISOString(),
    fields,
    extraFields: []
  }
  await writeJsonAtomic(path.join(dir, CLIENT_JSON), client)
  await writeTextAtomic(path.join(dir, NOTES_MD), `# ${trimmed}\n\n`)
  return client
}

export async function readClient(id: string): Promise<Client> {
  const { dir, slug } = await findClientDir(id)
  const client = await readJson<Client>(path.join(dir, CLIENT_JSON))
  // keep slug in sync with folder, and tolerate older/partial files
  client.slug = slug
  if (!Array.isArray(client.extraFields)) client.extraFields = []
  if (!client.fields || typeof client.fields !== 'object') client.fields = {}
  return client
}

export async function writeClient(client: Client): Promise<Client> {
  const { dir } = await findClientDir(client.id)
  await writeJsonAtomic(path.join(dir, CLIENT_JSON), client)
  return client
}

export async function renameClient(id: string, newName: string): Promise<Client> {
  const trimmed = newName.trim()
  if (!trimmed) throw new Error('EMPTY_NAME')
  const { vault, dir, slug } = await findClientDir(id)
  const client = await readJson<Client>(path.join(dir, CLIENT_JSON))
  client.name = trimmed
  // Folder slug is left stable to avoid breaking PDF paths; only the display
  // name changes. New clients still get a slug from their name.
  client.slug = slug
  await writeJsonAtomic(path.join(dir, CLIENT_JSON), client)
  void vault
  return client
}

export async function deleteClient(id: string): Promise<void> {
  const { dir } = await findClientDir(id)
  await fs.rm(dir, { recursive: true, force: true })
}

export async function openClientFolder(id: string): Promise<void> {
  const { dir } = await findClientDir(id)
  await shell.openPath(dir)
}

// ---- notes --------------------------------------------------------------

export async function readNotes(id: string): Promise<string> {
  const { dir } = await findClientDir(id)
  const file = path.join(dir, NOTES_MD)
  if (!existsSync(file)) return ''
  return fs.readFile(file, 'utf-8')
}

export async function writeNotes(id: string, markdown: string): Promise<void> {
  const { dir } = await findClientDir(id)
  await writeTextAtomic(path.join(dir, NOTES_MD), markdown)
}

export async function clientPdfsDir(id: string): Promise<string> {
  const { dir } = await findClientDir(id)
  const p = path.join(dir, PDFS)
  await fs.mkdir(p, { recursive: true })
  return p
}

export { findClientDir }
export type { FieldDef }

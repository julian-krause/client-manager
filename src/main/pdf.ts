import { promises as fs } from 'fs'
import { existsSync } from 'fs'
import path from 'path'
import { dialog, shell, BrowserWindow } from 'electron'
import type { PdfInfo } from '../shared/types'
import { clientPdfsDir } from './clients'

export async function listPdfs(id: string): Promise<PdfInfo[]> {
  const dir = await clientPdfsDir(id)
  if (!existsSync(dir)) return []
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const out: PdfInfo[] = []
  for (const e of entries) {
    if (!e.isFile()) continue
    if (!e.name.toLowerCase().endsWith('.pdf')) continue
    const st = await fs.stat(path.join(dir, e.name))
    out.push({
      filename: e.name,
      sizeBytes: st.size,
      modifiedAt: st.mtime.toISOString()
    })
  }
  out.sort((a, b) => a.filename.localeCompare(b.filename))
  return out
}

/** Open a file picker and COPY the chosen PDF into the client's pdfs/ folder.
 *  The original file is never moved or deleted. */
export async function addPdf(id: string): Promise<PdfInfo | null> {
  const win = BrowserWindow.getFocusedWindow() ?? undefined
  const result = await dialog.showOpenDialog(win!, {
    title: 'PDF auswählen',
    properties: ['openFile'],
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  })
  if (result.canceled || result.filePaths.length === 0) return null

  const src = result.filePaths[0]
  const dir = await clientPdfsDir(id)
  let target = path.join(dir, path.basename(src))

  // avoid clobbering an existing file with the same name
  if (existsSync(target)) {
    const ext = path.extname(target)
    const stem = path.basename(target, ext)
    let n = 2
    while (existsSync(path.join(dir, `${stem} (${n})${ext}`))) n++
    target = path.join(dir, `${stem} (${n})${ext}`)
  }

  await fs.copyFile(src, target)
  const st = await fs.stat(target)
  return {
    filename: path.basename(target),
    sizeBytes: st.size,
    modifiedAt: st.mtime.toISOString()
  }
}

export async function openPdf(id: string, filename: string): Promise<void> {
  const dir = await clientPdfsDir(id)
  const file = path.join(dir, path.basename(filename))
  if (!existsSync(file)) throw new Error('PDF_NOT_FOUND')
  await shell.openPath(file)
}

/** Extract text from a PDF locally. No internet involved. */
export async function extractPdfText(id: string, filename: string): Promise<string> {
  const dir = await clientPdfsDir(id)
  const file = path.join(dir, path.basename(filename))
  if (!existsSync(file)) throw new Error('PDF_NOT_FOUND')
  // pdf-parse is CommonJS; require it lazily so bundling stays simple.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const pdfParse = require('pdf-parse') as (b: Buffer) => Promise<{ text: string }>
  const buf = await fs.readFile(file)
  const data = await pdfParse(buf)
  return (data.text || '').trim()
}

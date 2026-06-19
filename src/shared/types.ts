// Shared types used by the main process, preload bridge, and React renderer.

export type Lang = 'de' | 'en'
export type Theme = 'dark' | 'light'
export type AiProvider = 'off' | 'api' | 'local'

/** One field in the standard client template. */
export interface FieldDef {
  /** Stable machine key, e.g. "caseNumber". Used in client.fields and email placeholders. */
  key: string
  /** Human label shown in the table, e.g. "Aktenzeichen". */
  label: string
}

export interface ActivityDef {
  id: string
  name: string
  /** Default duration in minutes; auto-filled when this activity is chosen. */
  minutes: number
}

export interface EmailTemplate {
  id: string
  name: string
  subject: string
  /** Body with {placeholders} that map to field keys, plus {date} and {name}. */
  body: string
}

export interface AiConfig {
  provider: AiProvider
  /** Anthropic model id, editable in case the default name changes. */
  model: string
  /** Stored locally only. Never bundled, never sent anywhere except Anthropic on extract. */
  apiKey: string
  /** Base URL for the local provider (Ollama). */
  localUrl: string
  /** Model name for the local provider. */
  localModel: string
}

export interface AppConfig {
  version: number
  lang: Lang
  theme: Theme
  /** The standard set of fields every client is seeded with. */
  fieldTemplate: FieldDef[]
  activities: ActivityDef[]
  emailTemplates: EmailTemplate[]
  ai: AiConfig
}

export interface ClientMeta {
  id: string
  name: string
  slug: string
  createdAt: string
}

export interface Client extends ClientMeta {
  /** key -> value, seeded from the template, editable per client. */
  fields: Record<string, string>
  /** Per-client extra field definitions added on top of the template. */
  extraFields: FieldDef[]
}

export interface PdfInfo {
  filename: string
  sizeBytes: number
  modifiedAt: string
}

export interface TimeEntry {
  id: string
  clientId: string
  clientName: string
  activity: string
  minutes: number
  minutesOverridden: boolean
  timestamp: string
  note: string
}

export interface MonthData {
  /** "YYYY-MM" */
  period: string
  entries: TimeEntry[]
  /** archived months are read-only */
  readOnly: boolean
}

export interface AiExtractResult {
  values: Record<string, string>
}

/** The full API surface exposed to the renderer via the preload bridge. */
export interface Api {
  // vault + config
  getVaultPath(): Promise<string | null>
  chooseVault(): Promise<string | null>
  readConfig(): Promise<AppConfig>
  writeConfig(config: AppConfig): Promise<AppConfig>

  // clients
  listClients(): Promise<ClientMeta[]>
  createClient(name: string): Promise<Client>
  readClient(id: string): Promise<Client>
  writeClient(client: Client): Promise<Client>
  renameClient(id: string, newName: string): Promise<Client>
  deleteClient(id: string): Promise<void>
  openClientFolder(id: string): Promise<void>

  // notes
  readNotes(id: string): Promise<string>
  writeNotes(id: string, markdown: string): Promise<void>

  // pdfs
  listPdfs(id: string): Promise<PdfInfo[]>
  addPdf(id: string): Promise<PdfInfo | null>
  openPdf(id: string, filename: string): Promise<void>
  extractPdfText(id: string, filename: string): Promise<string>

  // ai
  aiExtract(text: string, fields: FieldDef[]): Promise<AiExtractResult>

  // time tracking
  readActiveMonth(): Promise<MonthData>
  listArchives(): Promise<string[]>
  readArchive(period: string): Promise<MonthData>
  addTimeEntry(entry: Omit<TimeEntry, 'id' | 'timestamp'>): Promise<MonthData>
  updateTimeEntry(entry: TimeEntry): Promise<MonthData>
  deleteTimeEntry(entryId: string): Promise<MonthData>
  exportMonthCsv(period: string): Promise<{ saved: boolean; path?: string }>
}

import type { AppConfig } from './types'

export const CONFIG_VERSION = 1

/** Turn a client name into a filesystem-safe folder slug. */
export function slugify(name: string): string {
  const base = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return base || 'client'
}

export function uuid(): string {
  // Available in Node 19+ and modern browsers.
  return globalThis.crypto.randomUUID()
}

export function defaultConfig(): AppConfig {
  return {
    version: CONFIG_VERSION,
    lang: 'de',
    theme: 'dark',
    fieldTemplate: [
      { key: 'email', label: 'E-Mail' },
      { key: 'phone', label: 'Telefon' },
      { key: 'caseNumber', label: 'Aktenzeichen' },
      { key: 'address', label: 'Adresse' },
      { key: 'dateOfBirth', label: 'Geburtsdatum' }
    ],
    activities: [
      { id: uuid(), name: 'Brief lesen', minutes: 15 },
      { id: uuid(), name: 'Dokument schreiben', minutes: 30 },
      { id: uuid(), name: 'Telefonat', minutes: 10 }
    ],
    emailTemplates: [
      {
        id: uuid(),
        name: 'Standard',
        subject: 'Ihr Anliegen – Aktenzeichen {caseNumber}',
        body:
          'Sehr geehrte/r {name},\n\n' +
          'vielen Dank für Ihre Nachricht. Wir bearbeiten Ihr Anliegen ' +
          '(Aktenzeichen {caseNumber}) und melden uns in Kürze bei Ihnen.\n\n' +
          'Mit freundlichen Grüßen\n\n' +
          '{date}'
      }
    ],
    ai: {
      provider: 'off',
      model: 'claude-sonnet-4-6',
      apiKey: '',
      localUrl: 'http://localhost:11434',
      localModel: 'llama3.1'
    }
  }
}

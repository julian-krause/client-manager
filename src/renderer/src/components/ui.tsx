import React from 'react'

export function Modal(props: {
  title: string
  children: React.ReactNode
  onClose: () => void
}): React.JSX.Element {
  return (
    <div className="modal-backdrop" onMouseDown={props.onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <h3>{props.title}</h3>
        {props.children}
      </div>
    </div>
  )
}

/** Friendly text for the error codes thrown by the main process. */
export function explainError(message: string, t: (k: never) => string): string {
  const map: Record<string, string> = {
    NO_VAULT: 'Kein Datenordner gewählt. / No data folder selected.',
    CLIENT_NOT_FOUND: 'Mandant nicht gefunden. / Client not found.',
    EMPTY_NAME: 'Bitte einen Namen eingeben. / Please enter a name.',
    PDF_NOT_FOUND: 'PDF-Datei nicht gefunden. / PDF file not found.',
    ARCHIVE_NOT_FOUND: 'Archiv nicht gefunden. / Archive not found.',
    ENTRY_NOT_FOUND: 'Eintrag nicht gefunden. / Entry not found.',
    AI_OFF: 'KI ist deaktiviert (siehe Einstellungen). / AI is disabled (see settings).',
    AI_NO_KEY: 'Kein API-Schlüssel hinterlegt. / No API key configured.',
    AI_BAD_KEY: 'API-Schlüssel ungültig. / API key is invalid.',
    AI_EMPTY_TEXT: 'Kein Text im PDF gefunden. / No text found in the PDF.',
    AI_BAD_JSON: 'Antwort der KI konnte nicht gelesen werden. / Could not read the AI response.'
  }
  void t
  if (map[message]) return map[message]
  if (message.startsWith('CORRUPT_JSON')) return 'Beschädigte Datei. / Corrupt file.'
  if (message.startsWith('AI_HTTP_')) return 'Fehler beim Anbieter. / Provider error. (' + message + ')'
  if (message.startsWith('AI_LOCAL_HTTP_'))
    return 'Lokales Modell nicht erreichbar. / Local model unavailable.'
  return message
}

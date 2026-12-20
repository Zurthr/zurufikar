import type { Field, TableDef } from '~/utils/adminSchema'
import type { MediaItem, PageDoc } from '~~/shared/types'
import { withMedia } from '~~/shared/media'
import { docIsEmpty, type DocNode } from '~~/shared/pageDoc'

/*
 * A row in the database's shape <-> the admin form's shape. The form keeps lists and links as
 * lines of text (one per line), numbers and ids as strings from their inputs, and galleries as
 * copies so edits don't touch the row until it is saved.
 */

type Links = { label: string; url: string }[]
export const cloneMedia = (v: unknown): MediaItem[] => JSON.parse(JSON.stringify(v ?? []))

/** A body without the empty paragraphs the editor keeps at the end; null when there's nothing in it */
export function cleanDoc(doc: PageDoc | null | undefined): PageDoc | null {
  if (!doc || docIsEmpty(doc)) return null
  const content = [...(doc.content as DocNode[])]
  while (content.length > 1 && content.at(-1)!.type === 'paragraph' && !content.at(-1)!.content?.length) content.pop()
  return { type: 'doc', content }
}

export function toForm(f: Field, v: unknown): unknown {
  if (f.type === 'doc') return v ? JSON.parse(JSON.stringify(v)) : null
  if (f.type === 'list') return ((v as string[]) ?? []).join('\n')
  if (f.type === 'media') return cloneMedia(v)
  if (f.type === 'links') return ((v as Links) ?? []).map((l) => `${l.label} | ${l.url}`).join('\n')
  if (f.type === 'bool') return !!v
  return v ?? ''
}

export function fromForm(f: Field, v: unknown): unknown {
  const lines = () => String(v ?? '').split('\n').map((s) => s.trim()).filter(Boolean)
  if (f.type === 'list') return lines()
  if (f.type === 'doc') return cleanDoc(v as PageDoc | null)
  if (f.type === 'media') return cloneMedia(v)
  if (f.type === 'links') return lines().map((l) => { const [label, ...u] = l.split('|'); return { label: label!.trim(), url: u.join('|').trim() } })
  if (f.type === 'number' || f.type === 'tag' || f.type === 'ref') return v === '' || v === null || v === undefined ? null : Number(v)
  if (f.type === 'bool') return !!v
  return v === '' ? null : v
}

/** The form for a row (or a new one). A row from before the pages migration gets its gallery from `images`. */
export function formFrom(def: TableDef, row: Record<string, unknown> | null): Record<string, unknown> {
  const source: Record<string, unknown> = withMedia({ ...(row ?? def.blank()) })
  return Object.fromEntries(def.fields.map((f) => [f.key, toForm(f, source[f.key])]))
}

/** The columns to write. The older images column is kept in step with the gallery. */
export function payloadFrom(def: TableDef, form: Record<string, unknown>): Record<string, unknown> {
  const payload = Object.fromEntries(def.fields.map((f) => [f.key, fromForm(f, form[f.key])]))
  const media = def.fields.find((f) => f.type === 'media')
  if (media) payload.images = (payload[media.key] as MediaItem[]).map((m) => m.src)
  return payload
}

export const missingRequired = (def: TableDef, form: Record<string, unknown>) =>
  def.fields.find((f) => f.required && !String(form[f.key] ?? '').trim())

// Forms are set up in JM (Settings → Website forms) and come with the feed (lib/feed.json).
// When the feed has none yet, the built-in copy (lib/form-defaults.json, as JM ships them) is used.
import { FEED } from './feed'
import defaults from './form-defaults.json'

export type Option = { value: string; label: string }
export type Field = {
  key: string; label: string
  kind: 'text' | 'tel' | 'email' | 'textarea' | 'select' | 'number' | 'checkbox'
  required: boolean; hidden: boolean; help?: string; placeholder?: string; options?: Option[]
}
export type PhotoAsk = { key: string; label: string; required: boolean }
export type FormDef = {
  title: string; intro: string; job_type: string; button: string
  fields: Field[]; photos: { max: number; asks: PhotoAsk[] }
}
// Dollars only: what each answer adds up to (routes/site_forms.py ev_table).
export type EvTable = {
  base: Record<string, Record<string, [number, number]>>
  permit: { cities: Record<string, number>; default: [number, number] }
  panel: Record<string, [number, number]>
  round_to: number; note: string
}
export type FormDefs = { defs: Record<string, FormDef>; ev_table?: EvTable }

const fromFeed = (FEED as unknown as { form_defs?: FormDefs }).form_defs
export const FORMS: FormDefs = fromFeed?.defs ? fromFeed : (defaults as unknown as FormDefs)

export const formDef = (id: string): FormDef =>
  FORMS.defs[id] || (defaults as unknown as FormDefs).defs[id]

// Lead fields go to JM as the lead itself; every other field is an answer.
export const LEAD_FIELDS = new Set(['name', 'phone', 'email', 'address', 'city', 'zip', 'service', 'arrival_time', 'message'])

// The same sum as JM's ev_range: JM works it out again from its own prices when the lead comes in.
export function evRange(t: EvTable | undefined, a: Record<string, unknown>): [number, number] | null {
  if (!t) return null
  const dist = String(a.distance || ''), charger = String(a.charger || '')
  const by = a.charger_by === 'us' ? 'us' : 'customer'
  const keys = (charger === 'unsure' ? ['wall_connector', 'universal'] : [charger])
    .map(c => (t.base[`${c}:${by}`] ? `${c}:${by}` : `${c}:customer`))
  const rows = keys.map(k => t.base[k]?.[dist])
  if (!rows.length || !rows.every(Boolean)) return null
  const city = String(a.city || '').replace(/\s+/g, ' ').trim().toLowerCase()
  const permit: [number, number] = city in t.permit.cities ? [t.permit.cities[city], t.permit.cities[city]] : t.permit.default
  const panel = t.panel[String(a.panel_size || '')] || [0, 0]
  const lo = Math.min(...rows.map(r => r![0])) + permit[0] + panel[0]
  const hi = Math.max(...rows.map(r => r![1])) + permit[1] + panel[1]
  const step = t.round_to || 50
  return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step]
}

export const money = (n: number) => `$${n.toLocaleString('en-US')}`

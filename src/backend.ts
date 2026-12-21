import { createClient } from '@aws-amplifygen3/backend-client-js'

export const backend = createClient(
  import.meta.env.AMPLIFY_BACKEND_URL,
  import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
)

export type Role = 'keeper' | 'relative'
export interface Box { id: string; name: string; dedication: string | null; created_by: string; created_at: string }
export interface Member { box_id: string; user_id: string; role: Role; display_name: string; joined_at: string }
export interface Card {
  id: string; box_id: string; title: string; written_by: string; written_when: string
  ingredients: string; steps: string; story: string; tags: string[]
  photo: string | null; photo_back: string | null; thumb: string | null; share_token: string | null
  created_by: string; created_at: string; updated_at: string
}
export interface Memory { id: number; card_id: string; box_id: string; body: string; author_name: string; created_by: string; created_at: string }

// Card lists skip the two photo columns' full size; the grid uses the front photo only.
export const CARD_LIST_COLUMNS = 'id, box_id, title, written_by, written_when, tags, thumb, updated_at, created_by'

export const OFFLINE_TEXT = 'No connection right now. Nothing was lost; try again when you are back online.'

/** A fetch that never reached the server (offline, DNS, dropped Wi-Fi), as opposed to the server saying no. */
export function isNetworkError(e: { message?: string } | null | undefined): boolean {
  return Boolean(e) && (!navigator.onLine || /failed to fetch|networkerror|load failed|network request failed/i.test(e?.message ?? String(e)))
}

export function errText(e: { message?: string } | null | undefined): string {
  if (!e) return ''
  if (isNetworkError(e)) return OFFLINE_TEXT
  const m = e.message ?? String(e)
  if (/WRITE_CONFLICT|row-level security/i.test(m)) return 'You do not have permission to change that.'
  return m
}

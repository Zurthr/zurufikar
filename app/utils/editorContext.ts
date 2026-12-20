import type { InjectionKey } from 'vue'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { MediaItem } from '~~/shared/types'

/** What the editor's blocks need from the page around them: storage for uploads */
export interface PageEditorContext {
  sb: SupabaseClient
  folder: string // storage folder: posts, projects or experiences
  upload: (file: File, onProgress?: (p: number) => void) => Promise<MediaItem>
}
export const PAGE_EDITOR: InjectionKey<PageEditorContext> = Symbol('pageEditor')

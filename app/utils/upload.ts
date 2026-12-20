/*
 * Admin uploads to the public `media` bucket.
 * Photos (JPEG, PNG, WebP, AVIF) are made smaller in the browser before they leave it: WebP, at most
 * 2400px on the long side, plus a 640px-wide copy for grids and strips. Supabase's own image
 * resizing needs a paid plan, so this keeps pages light on the free one. GIF, SVG, video and PDF go
 * up as they are. Uploads report progress, which supabase-js can't, so they go through XHR.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { MediaItem } from '~~/shared/types'

const MAX = 2400
const THUMB = 640
const RESIZABLE = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

export interface StorageTarget {
  sb: SupabaseClient
  url: string // project URL (runtimeConfig.public.supabaseUrl)
  key: string // anon key
}

async function toWebp(bitmap: ImageBitmap, maxW: number, maxH: number, quality: number): Promise<{ blob: Blob; w: number; h: number }> {
  const scale = Math.min(1, maxW / bitmap.width, maxH / bitmap.height)
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, w, h)
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/webp', quality))
  if (!blob) throw new Error('This browser could not convert the image')
  return { blob, w, h }
}

/** Natural size of a picture or clip at a URL (or a local file's object URL) */
export function measure(src: string, kind: MediaItem['kind']): Promise<{ w: number; h: number } | null> {
  return new Promise((ok) => {
    if (kind === 'video') {
      const v = document.createElement('video')
      v.preload = 'metadata'
      v.muted = true
      v.onloadedmetadata = () => ok(v.videoWidth ? { w: v.videoWidth, h: v.videoHeight } : null)
      v.onerror = () => ok(null)
      v.src = src
    } else {
      const img = new Image()
      img.onload = () => ok(img.naturalWidth ? { w: img.naturalWidth, h: img.naturalHeight } : null)
      img.onerror = () => ok(null)
      img.src = src
    }
  })
}

/** One file into the bucket at `path`, reporting 0–1 progress. Resolves to its public URL. */
export async function putFile(t: StorageTarget, path: string, body: Blob, onProgress?: (p: number) => void): Promise<string> {
  const token = (await t.sb.auth.getSession()).data.session?.access_token
  if (!token) throw new Error('Signed out: sign in again to upload')
  await new Promise<void>((ok, fail) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${t.url}/storage/v1/object/media/${path.split('/').map(encodeURIComponent).join('/')}`)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.setRequestHeader('apikey', t.key)
    xhr.setRequestHeader('Content-Type', body.type || 'application/octet-stream')
    xhr.setRequestHeader('x-upsert', 'false')
    xhr.setRequestHeader('cache-control', 'max-age=31536000') // names are unique, so the file never changes
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total) }
    xhr.onload = () => {
      if (xhr.status < 300) return ok()
      let msg = `Upload failed (${xhr.status})`
      try { msg = JSON.parse(xhr.responseText).message ?? msg } catch { /* not JSON */ }
      fail(new Error(msg))
    }
    xhr.onerror = () => fail(new Error('Upload failed: network error'))
    xhr.send(body)
  })
  onProgress?.(1)
  return t.sb.storage.from('media').getPublicUrl(path).data.publicUrl
}

/** `folder/1734650000000-file-name`, without the extension */
const stem = (folder: string, name: string) => `${folder}/${Date.now()}-${name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').slice(0, 60) || 'file'}`
const extOf = (name: string) => name.match(/\.[^.]+$/)?.[0]?.toLowerCase() ?? ''

/**
 * Upload a file for a gallery: photos are resized and get a small copy, other files go as they are.
 * `thumb: false` skips the small copy (single images such as covers and logos).
 */
export async function uploadMedia(t: StorageTarget, folder: string, file: File, onProgress?: (p: number) => void, opts: { thumb?: boolean } = {}): Promise<MediaItem> {
  const base = stem(folder, file.name)
  const kind: MediaItem['kind'] = file.type.startsWith('video/') ? 'video' : 'image'

  if (RESIZABLE.includes(file.type)) {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const full = await toWebp(bitmap, MAX, MAX, 0.86)
    // keep the original if converting made it bigger and it didn't need shrinking
    const keepOriginal = full.blob.size >= file.size && full.w === bitmap.width
    const wantThumb = opts.thumb !== false && full.w > THUMB
    const small = wantThumb ? await toWebp(bitmap, THUMB, Infinity, 0.8) : null
    bitmap.close()
    // progress: the full file is most of the bytes
    const share = small ? full.blob.size / (full.blob.size + small.blob.size) : 1
    const src = await putFile(t, `${base}${keepOriginal ? extOf(file.name) : '.webp'}`, keepOriginal ? file : full.blob, (p) => onProgress?.(p * share))
    const thumb = small ? await putFile(t, `${base}.thumb.webp`, small.blob, (p) => onProgress?.(share + p * (1 - share))) : null
    return { src, thumb, alt: '', caption: null, w: full.w, h: full.h, kind }
  }

  const local = URL.createObjectURL(file)
  const size = file.type.startsWith('image/') || kind === 'video' ? await measure(local, kind) : null
  URL.revokeObjectURL(local)
  const src = await putFile(t, `${base}${extOf(file.name)}`, file, onProgress)
  return { src, thumb: null, alt: '', caption: null, w: size?.w ?? null, h: size?.h ?? null, kind }
}

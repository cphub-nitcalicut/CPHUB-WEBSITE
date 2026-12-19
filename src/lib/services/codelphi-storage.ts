import { randomBytes } from 'node:crypto'
import { normalizeSlug } from '@/lib/format'
import { createAdminClient } from '@/lib/supabase/admin'

export const CODELPHI_STORAGE_BUCKET = 'codelphi-assets'
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

export class CodelphiUploadError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

async function ensurePublicBucket() {
  const admin = createAdminClient()
  const { data: existing, error: getError } = await admin.storage.getBucket(
    CODELPHI_STORAGE_BUCKET
  )

  if (existing && !getError) {
    return admin
  }

  const { error: createError } = await admin.storage.createBucket(CODELPHI_STORAGE_BUCKET, {
    public: true,
    fileSizeLimit: MAX_IMAGE_BYTES,
    allowedMimeTypes: Object.keys(MIME_TO_EXT),
  })

  // Ignore race condition if another concurrent request created the bucket first.
  if (createError && !/already exists/i.test(createError.message)) {
    throw new Error(`Failed to initialize storage bucket: ${createError.message}`)
  }

  return admin
}

/**
 * Validates and uploads a Codelphi article image to Supabase Storage and returns its public URL.
 */
export async function uploadCodelphiImage(
  file: File,
  slugHint?: string
): Promise<{ url: string; path: string }> {
  const ext = MIME_TO_EXT[file.type]
  if (!ext) {
    throw new CodelphiUploadError('Only PNG, JPG, WebP, and GIF images are supported.')
  }

  if (file.size === 0) {
    throw new CodelphiUploadError('Uploaded image file is empty.')
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new CodelphiUploadError('Image must be 5 MB or smaller.')
  }

  const admin = await ensurePublicBucket()
  const folder = normalizeSlug(slugHint || '') || 'general'
  const baseName = normalizeSlug(file.name.replace(/\.[^.]+$/, '')) || 'image'
  const uniqueSuffix = `${Date.now()}-${randomBytes(4).toString('hex')}`
  const objectPath = `${folder}/${uniqueSuffix}-${baseName.slice(0, 40)}.${ext}`

  const buffer = Buffer.from(await file.arrayBuffer())
  const { error: uploadError } = await admin.storage
    .from(CODELPHI_STORAGE_BUCKET)
    .upload(objectPath, buffer, {
      contentType: file.type,
      cacheControl: '31536000',
      upsert: false,
    })

  if (uploadError) {
    throw new Error(`Failed to upload image to Supabase Storage: ${uploadError.message}`)
  }

  const { data } = admin.storage.from(CODELPHI_STORAGE_BUCKET).getPublicUrl(objectPath)
  return { url: data.publicUrl, path: objectPath }
}

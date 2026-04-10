import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { hasRole, ROLES } from '@/lib/auth/roles'
import { uploadImage, isCloudinaryConfigured } from '@/lib/cloudinary/client'

/**
 * POST /api/admin/upload
 *
 * Nimmt ein Bild als multipart/form-data entgegen (Feld `file`) und lädt es
 * nach Cloudinary hoch. Gibt { url } zurück — der Admin speichert diese URL
 * in der jeweiligen Airtable-Tabelle (Restaurant LogoURL, Fotos_URLs, …).
 *
 * Zugriff: alle Admin-Rollen.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ALLOWED_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.ADMIN_EVENT,
  ROLES.ADMIN_FINANZEN,
  ROLES.ADMIN_SCHAUSPIELER,
]

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
])

const MAX_BYTES = 8 * 1024 * 1024 // 8 MB

export async function POST(req: Request) {
  const session = await auth()
  if (!hasRole(session, ALLOWED_ROLES)) {
    return NextResponse.json(
      { error: 'Keine Berechtigung.' },
      { status: 403 },
    )
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      { error: 'Cloudinary nicht konfiguriert (CLOUDINARY_* env fehlt).' },
      { status: 503 },
    )
  }

  const formData = await req.formData().catch(() => null)
  if (!formData) {
    return NextResponse.json(
      { error: 'Ungültiger Request-Body (multipart erwartet).' },
      { status: 400 },
    )
  }

  const file = formData.get('file')
  const folder = (formData.get('folder') as string | null) ?? 'uploads'
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: 'Feld `file` fehlt oder ist kein File.' },
      { status: 400 },
    )
  }

  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { error: `Dateityp ${file.type} nicht erlaubt.` },
      { status: 400 },
    )
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `Datei zu gross (max. ${MAX_BYTES / 1024 / 1024} MB).` },
      { status: 413 },
    )
  }

  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  try {
    const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, '')
    const uploaded = await uploadImage(buffer, safeFolder || 'uploads', [
      'mordznacht',
      safeFolder || 'uploads',
    ])
    if (!uploaded) {
      return NextResponse.json(
        { error: 'Upload fehlgeschlagen.' },
        { status: 500 },
      )
    }
    return NextResponse.json({
      ok: true,
      url: uploaded.url,
      publicId: uploaded.publicId,
      width: uploaded.width,
      height: uploaded.height,
    })
  } catch (err) {
    console.error('[admin/upload] fehlgeschlagen', err)
    return NextResponse.json(
      { error: 'Upload fehlgeschlagen.' },
      { status: 500 },
    )
  }
}

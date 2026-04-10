/**
 * Cloudinary-Client (server-only).
 *
 * Wird für den Upload der Ticket-PDFs verwendet (Ordner `tickets/`).
 * Wenn keine Credentials gesetzt sind, liefern die Funktionen null
 * zurück — der Fulfill-Flow schreibt dann einfach keinen PDF-Link an
 * die Buchung (die Mail bekommt das PDF trotzdem als Attachment,
 * siehe Schritt 13).
 *
 * Sobald CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET
 * in der Env liegen, wird automatisch hochgeladen — kein Codechange nötig.
 */

import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary'

let configured = false

function ensureConfigured(): boolean {
  if (!isCloudinaryConfigured()) return false
  if (configured) return true
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  })
  configured = true
  return true
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  )
}

export type UploadedPdf = {
  url: string
  publicId: string
  bytes: number
}

export async function uploadTicketPdf(
  pdfBuffer: Buffer,
  publicId: string,
): Promise<UploadedPdf | null> {
  if (!ensureConfigured()) return null

  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'mordznacht/tickets',
        public_id: publicId,
        resource_type: 'raw',
        overwrite: true,
        format: 'pdf',
        tags: ['mordznacht', 'ticket'],
      },
      (error, response) => {
        if (error || !response) {
          reject(error ?? new Error('Cloudinary-Upload ohne Response'))
          return
        }
        resolve(response)
      },
    )
    stream.end(pdfBuffer)
  })

  return {
    url: result.secure_url,
    publicId: result.public_id,
    bytes: result.bytes,
  }
}

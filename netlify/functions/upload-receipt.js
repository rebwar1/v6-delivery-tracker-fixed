/**
 * Netlify Function: upload-receipt
 *
 * Uploads a receipt photo to Cloudinary using a signed upload, so the
 * Cloudinary API secret never leaves the server. Photos are organized
 * into folders named "receipts/<Month Year>" (e.g. "receipts/March 2026")
 * based on the receipt's date.
 *
 * Required environment variables (set in Netlify):
 *   CLOUDINARY_CLOUD_NAME
 *   CLOUDINARY_API_KEY
 *   CLOUDINARY_API_SECRET
 *
 * Request body (JSON):
 *   { "imageBase64": "<base64 jpeg, no data: prefix>",
 *     "mediaType": "image/jpeg",
 *     "folder": "March 2026" }
 *
 * Response body (JSON):
 *   { "url": "https://res.cloudinary.com/.../receipts/March%202026/abc123.jpg",
 *     "publicId": "receipts/March 2026/abc123" }
 *
 * If Cloudinary isn't configured, this returns a 200 with `url: null` so
 * the scan-and-fill flow keeps working without photo storage — saving an
 * expense never depends on this succeeding.
 */

const crypto = require('crypto')

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) }
  }

  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    // Not configured — let the caller continue without a stored photo.
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: null, configured: false })
    }
  }

  let payload
  try {
    payload = JSON.parse(event.body)
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid request body.' }) }
  }

  const { imageBase64, mediaType, folder } = payload || {}
  if (!imageBase64) {
    return { statusCode: 400, body: JSON.stringify({ error: 'No image provided.' }) }
  }

  // Build a safe folder path: "receipts/<Month Year>"
  const monthFolder = (folder || 'Unsorted').replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'Unsorted'
  const fullFolder = `receipts/${monthFolder}`

  const timestamp = Math.floor(Date.now() / 1000)

  // Signed upload: signature = sha1("folder=...&timestamp=..." + api_secret)
  const paramsToSign = `folder=${fullFolder}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex')

  try {
    const form = new FormData()
    form.append('file', `data:${mediaType || 'image/jpeg'};base64,${imageBase64}`)
    form.append('api_key', CLOUDINARY_API_KEY)
    form.append('timestamp', String(timestamp))
    form.append('folder', fullFolder)
    form.append('signature', signature)

    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
      method: 'POST',
      body: form
    })

    if (!response.ok) {
      const errText = await response.text()
      console.error('Cloudinary upload failed', response.status, errText)
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: null, error: 'Could not save the receipt photo, but your expense was still recorded.' })
      }
    }

    const data = await response.json()
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: data.secure_url, publicId: data.public_id, configured: true })
    }
  } catch (err) {
    console.error('upload-receipt failed', err)
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: null, error: 'Could not save the receipt photo, but your expense was still recorded.' })
    }
  }
}

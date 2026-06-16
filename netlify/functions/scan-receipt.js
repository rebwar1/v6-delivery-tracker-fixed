/**
 * Netlify Function: scan-receipt
 *
 * Receives a base64-encoded receipt photo and asks Claude to read it,
 * returning a small JSON object the Expenses form can use to pre-fill
 * amount, date, category, and a note.
 *
 * The Anthropic API key lives only here, as a server-side environment
 * variable (ANTHROPIC_API_KEY) — it is never sent to or stored in the
 * browser.
 *
 * Request body (JSON):
 *   { "imageBase64": "<base64 jpeg, no data: prefix>", "mediaType": "image/jpeg" }
 *
 * Response body (JSON):
 *   { "amount": number|null, "date": "YYYY-MM-DD"|null,
 *     "category": "fuel"|"repair"|"food"|"other", "note": string }
 */

const ALLOWED_CATEGORIES = ['fuel', 'repair', 'food', 'other']

const SYSTEM_PROMPT = `You read photos of receipts for a UK delivery driver's expense tracker.
Look at the receipt image and respond with ONLY a JSON object (no markdown, no commentary) in this exact shape:

{"amount": <number or null>, "date": "<YYYY-MM-DD or null>", "category": "<fuel|repair|food|other>", "note": "<short merchant/item name, max 40 chars>"}

Rules:
- "amount" is the final total paid, in pounds, as a plain number (e.g. 23.45). Use null if you can't find a total.
- "date" is the receipt date in YYYY-MM-DD format. Use null if no date is visible. Never use a future date.
- "category" must be exactly one of: fuel, repair, food, other.
  - fuel: petrol, diesel, EV charging
  - repair: garages, parts, tyres, servicing, car washes
  - food: cafes, restaurants, supermarkets, takeaways
  - other: anything else
- "note" is a short, human-readable label — usually the merchant/shop name.
- Respond with ONLY the JSON object, nothing else.`

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) }
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Receipt scanning isn\'t configured yet. Add an ANTHROPIC_API_KEY environment variable in Netlify.'
      })
    }
  }

  let payload
  try {
    payload = JSON.parse(event.body)
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid request body.' }) }
  }

  const { imageBase64, mediaType } = payload || {}
  if (!imageBase64) {
    return { statusCode: 400, body: JSON.stringify({ error: 'No image provided.' }) }
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 300,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: mediaType || 'image/jpeg',
                  data: imageBase64
                }
              },
              {
                type: 'text',
                text: 'Read this receipt and respond with the JSON object described in your instructions.'
              }
            ]
          }
        ]
      })
    })

    if (!response.ok) {
      const errText = await response.text()
      console.error('Anthropic API error', response.status, errText)
      return {
        statusCode: 502,
        body: JSON.stringify({ error: 'The receipt-reading service is unavailable right now. Please try again or enter the details manually.' })
      }
    }

    const data = await response.json()
    const textBlock = (data.content || []).find((block) => block.type === 'text')
    const rawText = textBlock ? textBlock.text : ''

    const cleaned = rawText.replace(/```json|```/g, '').trim()
    let parsed
    try {
      parsed = JSON.parse(cleaned)
    } catch {
      console.error('Could not parse model output as JSON:', rawText)
      return {
        statusCode: 502,
        body: JSON.stringify({ error: "Couldn't read that receipt clearly. Try a clearer photo, or enter the details manually." })
      }
    }

    const result = {
      amount: typeof parsed.amount === 'number' && parsed.amount > 0 ? parsed.amount : null,
      date: typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) ? parsed.date : null,
      category: ALLOWED_CATEGORIES.includes(parsed.category) ? parsed.category : 'other',
      note: typeof parsed.note === 'string' ? parsed.note.slice(0, 40) : ''
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(result)
    }
  } catch (err) {
    console.error('scan-receipt failed', err)
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Something went wrong reading the receipt. Please try again or enter the details manually.' })
    }
  }
}

import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * Card checkout through Stripe's HTTP API. No SDK is bundled.
 * A payout is paid only after Stripe reports payment_status=paid.
 * Stripe's minimum charge for INR is ₹50.
 */

export function parseInrPaise(label) {
  const match = String(label || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/)
  if (!match) return null
  const rupees = Number(match[1])
  if (!Number.isFinite(rupees) || rupees < 50) return null
  return Math.round(rupees * 100)
}

function stripeAuth(secret) {
  return { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/x-www-form-urlencoded' }
}

export async function createStripeCheckout({ secret, amountPaise, title, applicationId, workerUid, successUrl, cancelUrl }) {
  if (!secret) {
    const error = new Error('Set STRIPE_SECRET_KEY on the server before a card can be charged.')
    error.status = 503
    throw error
  }
  const body = new URLSearchParams()
  body.set('mode', 'payment')
  body.set('success_url', successUrl)
  body.set('cancel_url', cancelUrl)
  body.set('line_items[0][quantity]', '1')
  body.set('line_items[0][price_data][currency]', 'inr')
  body.set('line_items[0][price_data][unit_amount]', String(amountPaise))
  body.set('line_items[0][price_data][product_data][name]', String(title || 'AI WorkHub payout').slice(0, 120))
  body.set('metadata[applicationId]', applicationId)
  body.set('metadata[workerUid]', workerUid || '')
  body.set('payment_intent_data[metadata][applicationId]', applicationId)

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: stripeAuth(secret),
    body,
  })
  const data = await res.json()
  if (!res.ok) {
    const error = new Error(data?.error?.message || 'Stripe rejected the checkout.')
    error.status = res.status
    throw error
  }
  return { id: data.id, url: data.url }
}

export async function readStripeCheckout(secret, sessionId) {
  if (!secret) {
    const error = new Error('Set STRIPE_SECRET_KEY on the server before a payment can be confirmed.')
    error.status = 503
    throw error
  }
  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  })
  const data = await res.json()
  if (!res.ok) {
    const error = new Error(data?.error?.message || 'Stripe could not confirm this checkout.')
    error.status = res.status
    throw error
  }
  return {
    id: data.id,
    paid: data.payment_status === 'paid',
    applicationId: data.metadata?.applicationId || '',
    amountPaise: data.amount_total || 0,
    currency: data.currency || 'inr',
  }
}

export function verifyStripeWebhook(rawBody, signature, secret) {
  if (!secret || !signature) return null
  const parts = Object.fromEntries(signature.split(',').map((part) => part.split('=')))
  const timestamp = parts.t
  const expected = parts.v1
  if (!timestamp || !expected) return null
  const signed = `${timestamp}.${rawBody}`
  const digest = createHmac('sha256', secret).update(signed).digest('hex')
  const a = Buffer.from(digest)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  return JSON.parse(rawBody)
}

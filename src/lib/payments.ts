export type CheckoutConfirmation = {
  id: string
  paid: boolean
  applicationId: string
  amountPaise: number
  currency: string
}

export async function startCheckout(input: {
  applicationId: string
  amountLabel: string
  title: string
  workerUid: string
}): Promise<void> {
  const res = await fetch('/api/payments/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...input,
      successUrl: `${window.location.origin}/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${window.location.origin}/dashboard?payment=cancelled`,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Checkout could not be started.')
  }
  window.location.assign(data.url)
}

export async function confirmCheckout(sessionId: string): Promise<CheckoutConfirmation> {
  const res = await fetch(`/api/payments/session?id=${encodeURIComponent(sessionId)}`)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'The processor did not confirm this payment.')
  return data
}

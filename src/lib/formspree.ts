/**
 * Formspree Integration Engine
 * Endpoint: https://formspree.io/f/xwlljdol
 *
 * Dispatches inquiries (Hire AI Trainers, Become an AI Trainer, Contact & Support)
 * directly to the Formspree endpoint via standard JSON AJAX POST.
 */

export const FORMSPREE_ENDPOINT =
  import.meta.env.VITE_FORMSPREE_ENDPOINT || 'https://formspree.io/f/xwlljdol'

export interface FormspreeResponse {
  success: boolean
  message?: string
  errors?: Array<{ field?: string; message: string }>
}

export async function submitToFormspree(
  payload: Record<string, any>,
  customEndpoint?: string
): Promise<FormspreeResponse> {
  const endpoint = customEndpoint || FORMSPREE_ENDPOINT

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...payload,
        submittedAt: new Date().toISOString(),
        platform: 'AI WorkHub Enterprise Portal',
      }),
    })

    const data = await res.json().catch(() => ({}))

    if (res.ok) {
      return {
        success: true,
        message: 'Your inquiry has been transmitted successfully! Our team will contact you shortly.',
      }
    }

    const errorMsg =
      data.error ||
      (Array.isArray(data.errors) && data.errors.map((e: any) => e.message).join(', ')) ||
      'Failed to submit form to Formspree. Please check your network connection.'

    return {
      success: false,
      message: errorMsg,
      errors: data.errors,
    }
  } catch (err: any) {
    console.error('Formspree transmission error:', err)
    return {
      success: false,
      message: err?.message || 'Network error while transmitting form. Please retry.',
    }
  }
}

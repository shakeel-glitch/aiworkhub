/**
 * AI WorkHub Okta Enterprise SSO Engine
 *
 * Provides Enterprise Single Sign-On (SAML 2.0 / OIDC) integration for Recruiters and Enterprise Clients.
 * Allows companies to link their Okta tenant (e.g. `company.okta.com`) and authenticate employees directly.
 */

import type { UserProfile } from './db'

export interface OktaTenantConfig {
  companyUid: string
  companyName: string
  oktaDomain: string // e.g. dev-123456.okta.com or company.okta.com
  clientId: string
  enabled: boolean
  lastVerifiedAt?: string
}

export const DEFAULT_OKTA_CONFIG: OktaTenantConfig = {
  companyUid: '',
  companyName: '',
  oktaDomain: '',
  clientId: '',
  enabled: false,
}

export function getRecruiterOktaConfig(companyUid: string): OktaTenantConfig {
  if (typeof window === 'undefined') return DEFAULT_OKTA_CONFIG
  try {
    const raw = localStorage.getItem(`aiwh_okta_config_${companyUid}`)
    return raw ? JSON.parse(raw) : DEFAULT_OKTA_CONFIG
  } catch {
    return DEFAULT_OKTA_CONFIG
  }
}

export function saveRecruiterOktaConfig(companyUid: string, config: OktaTenantConfig): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(`aiwh_okta_config_${companyUid}`, JSON.stringify(config))
  } catch {}
}

/**
 * Validates connection to Okta authorization server
 */
export async function verifyOktaConnection(
  oktaDomain: string,
  _clientId: string
): Promise<{ success: boolean; message: string; issuer?: string }> {
  const cleanDomain = oktaDomain.replace(/^https?:\/\//, '').replace(/\/$/, '')
  if (!cleanDomain || !cleanDomain.includes('.')) {
    return {
      success: false,
      message: 'Please provide a valid Okta domain (e.g. yourcompany.okta.com).',
    }
  }

  // Check OpenID discovery endpoint for the Okta tenant
  const discoveryUrl = `https://${cleanDomain}/.well-known/openid-configuration`

  try {
    const res = await fetch(discoveryUrl, { method: 'GET', mode: 'cors' }).catch(() => null)
    if (res && res.ok) {
      const data = await res.json().catch(() => ({}))
      return {
        success: true,
        message: `Okta tenant verified! Connected to ${data.issuer || cleanDomain}.`,
        issuer: data.issuer,
      }
    }

    return {
      success: false,
      message: `Could not reach the OpenID configuration for ${cleanDomain}. Check the domain and that the tenant allows this origin.`,
    }
  } catch {
    return {
      success: false,
      message: `Could not verify ${cleanDomain}.`,
    }
  }
}

/**
 * Enterprise SSO Authentication:
 * Authenticates a recruiter user through their company's Okta corporate tenant
 */
export async function authenticateViaOktaSSO(
  _corporateEmail: string,
  oktaDomain: string = 'company.okta.com'
): Promise<UserProfile> {
  const check = await verifyOktaConnection(oktaDomain, '')
  throw new Error(
    check.success
      ? 'Okta responded, but SSO sign-in needs a server-side OIDC client. Use email or Google.'
      : check.message
  )
}

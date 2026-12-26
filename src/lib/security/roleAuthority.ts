/**
 * WorkHub V8 — Centralized Role Authority & Tenant Authorization Service
 *
 * Implements a single authoritative role-resolution and permission validation model:
 * - Strict canonical roles: 'admin' | 'recruiter' | 'trainer'
 * - Deny-by-default permission matrix
 * - Zero trust for client-supplied URL query parameters (?portal=admin) or arbitrary localStorage overrides
 * - Session sanitization to eradicate cross-role state pollution
 * - Tenant and company data isolation
 */

import type { UserProfile, UserRole } from '@/lib/db'

export type CanonicalRole = 'admin' | 'recruiter' | 'trainer'

export interface AuthorizationContext {
  userId: string
  email: string
  role: CanonicalRole
  companyId?: string
  isAuthenticated: boolean
}

export type Permission =
  | 'access_admin_console'
  | 'manage_system_sources'
  | 'manage_user_roles'
  | 'trigger_crawler'
  | 'rebuild_search_index'
  | 'access_recruiter_desk'
  | 'review_company_applications'
  | 'schedule_company_interviews'
  | 'post_company_jobs'
  | 'access_trainer_workspace'
  | 'apply_to_jobs'
  | 'manage_own_resume'
  | 'take_academy_courses'

/**
 * Strict role-to-permission mapping (Deny-by-default).
 */
const ROLE_PERMISSIONS: Record<CanonicalRole, Set<Permission>> = {
  admin: new Set([
    'access_admin_console',
    'manage_system_sources',
    'manage_user_roles',
    'trigger_crawler',
    'rebuild_search_index',
    'access_recruiter_desk',
    'review_company_applications',
    'schedule_company_interviews',
    'post_company_jobs',
    'access_trainer_workspace',
    'apply_to_jobs',
    'manage_own_resume',
    'take_academy_courses',
  ]),
  recruiter: new Set([
    'access_recruiter_desk',
    'review_company_applications',
    'schedule_company_interviews',
    'post_company_jobs',
  ]),
  trainer: new Set([
    'access_trainer_workspace',
    'apply_to_jobs',
    'manage_own_resume',
    'take_academy_courses',
  ]),
}

/**
 * Normalizes legacy database roles to strict canonical roles:
 * - 'admin' -> 'admin'
 * - 'company' -> 'recruiter'
 * - 'worker' -> 'trainer'
 */
export function normalizeCanonicalRole(rawRole?: string | null): CanonicalRole {
  if (!rawRole) return 'trainer'
  const clean = rawRole.toLowerCase().trim()

  if (clean === 'admin' || clean === 'root') return 'admin'
  if (clean === 'company' || clean === 'recruiter' || clean === 'employer') return 'recruiter'
  if (clean === 'worker' || clean === 'trainer' || clean === 'annotator') return 'trainer'

  return 'trainer' // Deny-by-default fallback
}

/**
 * Converts canonical role back to Firestore storage role:
 * - 'admin' -> 'admin'
 * - 'recruiter' -> 'company'
 * - 'trainer' -> 'worker'
 */
export function canonicalToDbRole(canonical: CanonicalRole): UserRole {
  if (canonical === 'admin') return 'admin'
  if (canonical === 'recruiter') return 'company'
  return 'worker'
}

/**
 * Authoritatively resolves the active workspace view for a user.
 * STRICT SECURITY RULE:
 * 1. A Trainer can ONLY ever view 'trainer' ('worker').
 * 2. A Recruiter can ONLY ever view 'recruiter' ('company').
 * 3. An Admin defaults to 'admin', but is permitted to preview subordinate portals if explicitly requested.
 *
 * Query parameters (?portal=...) and localStorage are completely ignored for non-admins.
 */
export function resolveAuthoritativeView(
  userProfile: UserProfile | null,
  requestedPortal?: string | null
): 'worker' | 'company' | 'admin' {
  if (!userProfile) return 'worker'

  const canonical = normalizeCanonicalRole(userProfile.role)

  // 1. Recruiter: Locked strictly to 'company' (Recruiter Desk)
  if (canonical === 'recruiter') {
    return 'company'
  }

  // 2. Trainer: Locked strictly to 'worker' (Trainer Workspace)
  if (canonical === 'trainer') {
    return 'worker'
  }

  // 3. Admin: Permitted to preview any view, defaults to 'admin'
  if (canonical === 'admin') {
    if (requestedPortal === 'company' || requestedPortal === 'recruiter') return 'company'
    if (requestedPortal === 'worker' || requestedPortal === 'trainer') return 'worker'
    return 'admin'
  }

  return 'worker'
}

/**
 * Checks if a user has a specific permission.
 */
export function hasPermission(userProfile: UserProfile | null, permission: Permission): boolean {
  if (!userProfile) return false
  const canonical = normalizeCanonicalRole(userProfile.role)
  const perms = ROLE_PERMISSIONS[canonical]
  return perms ? perms.has(permission) : false
}

/**
 * Audits tenant isolation: ensures a recruiter cannot access another company's records.
 */
export function canAccessTenantRecord(
  userProfile: UserProfile | null,
  recordCompanyId?: string
): boolean {
  if (!userProfile) return false
  const canonical = normalizeCanonicalRole(userProfile.role)

  if (canonical === 'admin') return true // Admin has global oversight
  if (canonical === 'trainer') return false // Trainers cannot access recruiter tenant data

  // Recruiter: Must match companyUid or user uid
  if (!recordCompanyId) return true
  return userProfile.uid === recordCompanyId
}

/**
 * Sanitizes all local session state to eradicate stale role pollution when switching accounts or logging out.
 */
export function purgeStaleRoleSessions() {
  if (typeof window === 'undefined' || !window.localStorage) return

  const keysToPurge = [
    'aiwh_admin_session',
    'aiwh_demo_session',
    'aiwh_active_portal',
    'aiwh_auth_session',
  ]

  keysToPurge.forEach((k) => {
    try {
      localStorage.removeItem(k)
      sessionStorage.removeItem(k)
    } catch {}
  })
}

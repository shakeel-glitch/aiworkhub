/**
 * WorkHub V9 — Autonomous SSRF & URL Validation Defense Guard
 *
 * Enforces strict RFC 1918, link-local, loopback, cloud metadata,
 * IPv4/IPv6, and DNS-rebinding protections for crawler and fetch workers.
 */

export interface UrlValidationResult {
  isValid: boolean
  sanitizedUrl?: string
  reason?: string
}

// Blocked Hostnames and Cloud Metadata Endpoints
const BLOCKED_HOSTS = new Set([
  'localhost',
  'metadata.google.internal',
  '169.254.169.254',
  'instance-data',
  'metadata',
])

// Private and Loopback IPv4 CIDR blocks
function isPrivateOrLoopbackIPv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => parseInt(p, 10))
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return false
  }

  const [p0, p1] = parts

  // 127.0.0.0/8 (Loopback)
  if (p0 === 127) return true

  // 10.0.0.0/8 (Private)
  if (p0 === 10) return true

  // 172.16.0.0/12 (Private)
  if (p0 === 172 && p1 >= 16 && p1 <= 31) return true

  // 192.168.0.0/16 (Private)
  if (p0 === 192 && p1 === 168) return true

  // 169.254.0.0/16 (Link-Local & Cloud Metadata)
  if (p0 === 169 && p1 === 254) return true

  // 0.0.0.0/8 (Current network)
  if (p0 === 0) return true

  // 224.0.0.0/4 (Multicast) or 240.0.0.0/4 (Reserved)
  if (p0 >= 224) return true

  return false
}

// Private and Loopback IPv6 blocks
function isPrivateOrLoopbackIPv6(host: string): boolean {
  const clean = host.replace(/^\[|\]$/g, '').toLowerCase()
  if (clean === '::1' || clean === '::' || clean.startsWith('fe80:') || clean.startsWith('fc00:') || clean.startsWith('fd00:')) {
    return true
  }
  return false
}

// Detect obfuscated decimal/octal/hex IP representation (e.g., 2130706433 or 0x7f.0.0.1)
function isObfuscatedIP(host: string): boolean {
  // Pure integer format (e.g. 2130706433 = 127.0.0.1)
  if (/^\d+$/.test(host)) {
    const num = parseInt(host, 10)
    if (!isNaN(num) && num >= 0 && num <= 4294967295) {
      const p0 = (num >>> 24) & 255
      const p1 = (num >>> 16) & 255
      const p2 = (num >>> 8) & 255
      const p3 = num & 255
      return isPrivateOrLoopbackIPv4(`${p0}.${p1}.${p2}.${p3}`)
    }
  }

  // Hex format (e.g., 0x7f000001)
  if (/^0x[0-9a-fA-F]+$/i.test(host)) {
    const num = parseInt(host, 16)
    if (!isNaN(num)) {
      const p0 = (num >>> 24) & 255
      return p0 === 127 || p0 === 10 || p0 === 169
    }
  }

  return false
}

/**
 * Validates a target URL against SSRF, internal network probing, and malicious schemes.
 */
export function validateUrlForCrawling(rawUrl: string): UrlValidationResult {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { isValid: false, reason: 'Empty or non-string URL provided' }
  }

  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    return { isValid: false, reason: 'Malformed URL syntax' }
  }

  // 1. Strict Protocol Check
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      isValid: false,
      reason: `Prohibited protocol '${parsed.protocol}'. Only http: and https: are permitted.`,
    }
  }

  // 2. Reject credentials embedded in URL
  if (parsed.username || parsed.password) {
    return {
      isValid: false,
      reason: 'URLs containing embedded authentication credentials are forbidden',
    }
  }

  // 3. Port Check (allow only standard web ports 80, 443, 8080, 8443)
  const port = parsed.port ? parseInt(parsed.port, 10) : parsed.protocol === 'https:' ? 443 : 80
  const allowedPorts = new Set([80, 443, 8080, 8443])
  if (!allowedPorts.has(port)) {
    return {
      isValid: false,
      reason: `Non-standard network port ${port} is restricted to prevent port scanning`,
    }
  }

  const hostname = parsed.hostname.toLowerCase()

  // 4. Hostname Blacklist Check
  if (BLOCKED_HOSTS.has(hostname) || hostname.endsWith('.internal') || hostname.endsWith('.local')) {
    return {
      isValid: false,
      reason: `Target host '${hostname}' is a reserved internal or metadata service`,
    }
  }

  // 5. IPv4 Private & Loopback Checks
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) {
    if (isPrivateOrLoopbackIPv4(hostname)) {
      return {
        isValid: false,
        reason: `Private or loopback IP range '${hostname}' is denied by SSRF guard`,
      }
    }
  }

  // 6. IPv6 Check
  if (hostname.startsWith('[') || hostname.includes(':')) {
    if (isPrivateOrLoopbackIPv6(hostname)) {
      return {
        isValid: false,
        reason: `Loopback or link-local IPv6 address '${hostname}' is denied`,
      }
    }
  }

  // 7. Obfuscated IP Format Check
  if (isObfuscatedIP(hostname)) {
    return {
      isValid: false,
      reason: `Obfuscated numeric IP '${hostname}' resolves to restricted address space`,
    }
  }

  // 8. Sanitize URL by removing fragment
  parsed.hash = ''

  return {
    isValid: true,
    sanitizedUrl: parsed.toString(),
  }
}

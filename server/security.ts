import dns from 'node:dns/promises';
import net from 'node:net';

export const ALLOWED_PROVIDERS = ['openai', 'gemini', 'anthropic', 'custom'] as const;
export type AIProviderId = (typeof ALLOWED_PROVIDERS)[number];

export const DEFAULT_PROVIDER_MODELS: Record<AIProviderId, string> = {
  openai: 'gpt-4o-mini',
  gemini: 'gemini-2.0-flash',
  anthropic: 'claude-3-5-haiku-latest',
  custom: '',
};

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  '0.0.0.0',
]);

/**
 * Checks whether an IPv4 address belongs to loopback, private, link-local,
 * carrier-grade NAT, multicast, documentation, or unspecified ranges.
 */
export function isBlockedIPv4(ip: string): boolean {
  const parts = ip.split('.').map((part) => Number(part));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8 unspecified
  if (a === 10) return true; // 10.0.0.0/8 RFC1918
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC1918
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC1918
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
  if (a === 198 && b === 51 && parts[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && parts[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved
  return false;
}

/**
 * Checks whether an IPv6 address belongs to loopback, unique-local, link-local,
 * IPv4-mapped private/loopback, or unspecified ranges.
 */
export function isBlockedIPv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().split('%')[0];
  if (!ip) return true;
  if (ip === '::' || ip === '::1' || ip === '0:0:0:0:0:0:0:1' || ip === '0:0:0:0:0:0:0:0') {
    return true;
  }
  // IPv4-mapped IPv6 ::ffff:a.b.c.d
  const v4Mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (v4Mapped) {
    return isBlockedIPv4(v4Mapped[1]);
  }
  // Hex form of IPv4-mapped ::ffff:7f00:0001
  if (ip.startsWith('::ffff:')) {
    return true;
  }
  // fc00::/7 unique local address (fc.. or fd..)
  if (/^f[cd][0-9a-f]{2}:/.test(ip) || /^f[cd][0-9a-f]{0,2}$/.test(ip)) {
    return true;
  }
  // fe80::/10 link-local
  if (/^fe[89ab][0-9a-f]?:/.test(ip)) {
    return true;
  }
  // ff00::/8 multicast
  if (ip.startsWith('ff')) {
    return true;
  }
  return false;
}

export function isBlockedIp(address: string): boolean {
  const family = net.isIP(address);
  if (family === 4) return isBlockedIPv4(address);
  if (family === 6) return isBlockedIPv6(address);
  return true;
}

export interface UrlValidationResult {
  ok: boolean;
  normalizedUrl?: string;
  hostname?: string;
  error?: string;
}

/**
 * Pure syntactic validation for a custom OpenAI-compatible HTTPS base URL.
 */
export function validateCustomBaseUrlSyntax(rawUrl: string): UrlValidationResult {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'Custom base URL is required for the Custom provider.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'Custom base URL must be a valid URL (for example, https://api.example.com/v1).' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Custom base URL must use HTTPS to protect your API key in transit.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Custom base URL must not contain embedded usernames or passwords.' };
  }

  if (parsed.search || parsed.hash) {
    return { ok: false, error: 'Custom base URL must not include query strings or fragments.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal')) {
    return { ok: false, error: 'Localhost, internal, and metadata hosts are blocked for security.' };
  }

  if (net.isIP(host) !== 0 && isBlockedIp(host)) {
    return { ok: false, error: 'Private, loopback, link-local, and reserved IP addresses are blocked for security.' };
  }

  if (parsed.port && parsed.port !== '443') {
    const portNum = Number(parsed.port);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      return { ok: false, error: 'Invalid port in custom base URL.' };
    }
    if ([22, 25, 3306, 5432, 6379, 27017].includes(portNum)) {
      return { ok: false, error: 'Selected port is not allowed for custom API endpoints.' };
    }
  }

  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  const normalizedUrl = `${parsed.origin}${cleanPath}`;
  return { ok: true, normalizedUrl, hostname: host };
}

/**
 * Resolves DNS and ensures every resolved IP is public before making an outbound request.
 */
export async function validateCustomBaseUrlWithDns(
  rawUrl: string,
  lookupFn: (hostname: string) => Promise<Array<{ address: string; family: number }>> = (h) =>
    dns.lookup(h, { all: true, verbatim: true })
): Promise<UrlValidationResult> {
  const syntax = validateCustomBaseUrlSyntax(rawUrl);
  if (!syntax.ok || !syntax.hostname || !syntax.normalizedUrl) {
    return syntax;
  }

  if (net.isIP(syntax.hostname) !== 0) {
    return syntax;
  }

  try {
    const records = await lookupFn(syntax.hostname);
    if (!records || records.length === 0) {
      return { ok: false, error: 'Could not resolve custom endpoint hostname.' };
    }
    for (const record of records) {
      if (isBlockedIp(record.address)) {
        return {
          ok: false,
          error: 'Custom endpoint resolves to a private, loopback, or restricted IP address and was blocked.',
        };
      }
    }
    return syntax;
  } catch {
    return { ok: false, error: 'Failed to resolve custom endpoint hostname via DNS.' };
  }
}

/**
 * Redacts potential API keys or bearer tokens from error strings before returning them to the client.
 */
export function redactSecret(text: string, secret?: string): string {
  let out = String(text || '').slice(0, 800);
  if (secret && secret.trim().length >= 4) {
    out = out.split(secret.trim()).join('[REDACTED]');
  }
  out = out.replace(/sk-[a-zA-Z0-9_-]{8,}/g, '[REDACTED]');
  out = out.replace(/AIza[a-zA-Z0-9_-]{12,}/g, '[REDACTED]');
  out = out.replace(/Bearer\s+[a-zA-Z0-9._~+/=-]{8,}/gi, 'Bearer [REDACTED]');
  return out;
}

/**
 * Reads a Fetch Response body safely with a hard byte ceiling to prevent memory exhaustion.
 */
export async function readBoundedBody(response: Response, maxBytes: number): Promise<string> {
  const contentLength = response.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new Error(`Provider response exceeded the ${Math.round(maxBytes / 1024)}KB safety limit.`);
  }

  if (!response.body) {
    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new Error(`Provider response exceeded the ${Math.round(maxBytes / 1024)}KB safety limit.`);
    }
    return text;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error(`Provider response exceeded the ${Math.round(maxBytes / 1024)}KB safety limit.`);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

export function isValidProvider(value: unknown): value is AIProviderId {
  return typeof value === 'string' && (ALLOWED_PROVIDERS as readonly string[]).includes(value);
}

export function sanitizeModelName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 120) return null;
  if (!/^[a-zA-Z0-9._:/-]+$/.test(trimmed)) return null;
  return trimmed;
}

export function sanitizeApiKey(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length < 8 || trimmed.length > 512) return null;
  if (/[\r\n\0]/.test(trimmed)) return null;
  return trimmed;
}

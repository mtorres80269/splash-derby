// Premium unlock codes: "<payload>.<signature>", signed offline with a private key
// that only the seller has. The app holds the public key, so it can check a code
// without any server. A determined developer can still patch the check out.

export interface License {
  name: string
  expires: string // YYYY-MM-DD, valid through the end of that day
}

const algorithm = { name: 'ECDSA', namedCurve: 'P-256' }

const fromBase64Url = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

export async function readLicense(code: string, publicKey: JsonWebKey, now = new Date()): Promise<License | null> {
  try {
    const [payload, signature, extra] = code.trim().split('.')
    if (!payload || !signature || extra !== undefined) return null
    const key = await crypto.subtle.importKey('jwk', publicKey, algorithm, false, ['verify'])
    const valid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      fromBase64Url(signature),
      new TextEncoder().encode(payload),
    )
    if (!valid) return null
    const license = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as License
    const end = new Date(`${license.expires}T23:59:59`)
    return typeof license.name === 'string' && end >= now ? license : null
  } catch {
    return null
  }
}

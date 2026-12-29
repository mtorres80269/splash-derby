import { describe, expect, it } from 'vitest'
import { readLicense } from './license'

async function signer() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const publicKey = await crypto.subtle.exportKey('jwk', pair.publicKey)
  const base64Url = (binary: string) => btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const encode = (data: ArrayBuffer | string) => base64Url(typeof data === 'string' ? data : String.fromCharCode(...new Uint8Array(data)))
  const issue = async (expires: string, name = 'Ana') => {
    const payload = encode(JSON.stringify({ name, expires }))
    const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, new TextEncoder().encode(payload))
    return `${payload}.${encode(signature)}`
  }
  return { publicKey, issue }
}

describe('unlock codes', () => {
  const now = new Date('2026-12-30T12:00:00')

  it('accepts a signed code until the end of its last day', async () => {
    const { publicKey, issue } = await signer()
    expect(await readLicense(await issue('2026-12-30'), publicKey, now)).toEqual({ name: 'Ana', expires: '2026-12-30' })
  })

  it('rejects expired, altered, foreign and junk codes', async () => {
    const mine = await signer()
    const other = await signer()
    const code = await mine.issue('2027-01-01')
    const forged = `${btoa('{"name":"Ana","expires":"2099-01-01"}').replace(/=+$/, '')}.${code.split('.')[1]}`
    expect(await readLicense(await mine.issue('2026-12-29'), mine.publicKey, now)).toBeNull()
    expect(await readLicense(forged, mine.publicKey, now)).toBeNull()
    expect(await readLicense(await other.issue('2027-01-01'), mine.publicKey, now)).toBeNull()
    expect(await readLicense('hello', mine.publicKey, now)).toBeNull()
  })
})

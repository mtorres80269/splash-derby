// Seller's tool.
//   node scripts/license.mjs keygen                  create your signing keys (once)
//   node scripts/license.mjs issue "Buyer name" 365  print an unlock code valid for 365 days
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { webcrypto } from 'node:crypto'

const root = new URL('..', import.meta.url)
const privateFile = new URL('.keys/private.json', root)
const publicFile = new URL('src/publicKey.json', root)
const algorithm = { name: 'ECDSA', namedCurve: 'P-256' }
const base64Url = (data) => Buffer.from(data).toString('base64url')
const [command, name, days] = process.argv.slice(2)

if (command === 'keygen') {
  if (existsSync(privateFile)) throw new Error('.keys/private.json already exists. Delete it yourself to replace it; old codes will stop working.')
  const pair = await webcrypto.subtle.generateKey(algorithm, true, ['sign', 'verify'])
  mkdirSync(new URL('.keys/', root), { recursive: true })
  writeFileSync(privateFile, JSON.stringify(await webcrypto.subtle.exportKey('jwk', pair.privateKey)))
  writeFileSync(publicFile, JSON.stringify(await webcrypto.subtle.exportKey('jwk', pair.publicKey), null, 2) + '\n')
  console.log('Keys created. Back up .keys/private.json and never share or commit it.')
} else if (command === 'issue' && name && Number(days) > 0) {
  const key = await webcrypto.subtle.importKey('jwk', JSON.parse(readFileSync(privateFile, 'utf8')), algorithm, false, ['sign'])
  const expires = new Date(Date.now() + Number(days) * 86_400_000).toLocaleDateString('en-CA')
  const payload = base64Url(JSON.stringify({ name, expires }))
  const signature = await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(payload))
  console.log(`${payload}.${base64Url(signature)}`)
  console.error(`(for ${name}, valid through ${expires})`)
} else {
  console.log('Usage: node scripts/license.mjs keygen | issue "Buyer name" <days>')
}

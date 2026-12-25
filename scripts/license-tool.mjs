#!/usr/bin/env node
/**
 * Company Engineer License Tool (Ed25519).
 * Internal tool for generating keys, signing MEMS1 License Keys, and activating on-premise instances.
 * NEVER deploy private keys to customer environments.
 */
import crypto from 'node:crypto'

function arg(name, fallback) {
  const idx = process.argv.indexOf(`--${name}`)
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback
}

const cmd = process.argv[2]

if (cmd === 'keygen') {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519')
  const pubDer = publicKey.export({ type: 'spki', format: 'der' }).toString('base64')
  const privPem = privateKey.export({ type: 'pkcs8', format: 'pem' })
  console.log('=== PUBLIC KEY (LICENSE_PUBLIC_KEY in customer .env) ===')
  console.log(pubDer)
  console.log('\n=== PRIVATE KEY (KEEP SECRET AT COMPANY ONLY) ===')
  console.log(privPem.trim())
} else if (cmd === 'sign') {
  const privPem = arg('private')
  const orgId = arg('org-id')
  const orgName = arg('org-name')
  const modules = (arg('modules', '') || '').split(',').map((s) => s.trim()).filter(Boolean)
  const days = Number(arg('days', '365'))
  const maxUsers = Number(arg('max-users', '100'))
  const licenseId = arg('license-id', `MEMS-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`)

  if (!privPem || !orgId || !orgName || modules.length === 0) {
    console.error('Usage: node scripts/license-tool.mjs sign --private <pem-or-base64> --org-id <uuid> --org-name "<name>" --modules M1,M2 [--days 365] [--max-users 100]')
    process.exit(1)
  }

  const keyObj = privPem.includes('BEGIN PRIVATE KEY')
    ? crypto.createPrivateKey(privPem)
    : crypto.createPrivateKey({ key: Buffer.from(privPem, 'base64'), format: 'der', type: 'pkcs8' })

  const now = new Date()
  const expires = new Date(now.getTime() + days * 86400_000)
  const payload = {
    licenseId,
    organizationId: orgId,
    orgName,
    allowedModules: modules,
    issuedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    maxUsers,
    licenseVersion: 1,
  }
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const content = Buffer.from(`MEMS1.${payloadB64}`, 'utf8')
  const sigB64 = crypto.sign(null, content, keyObj).toString('base64url')
  console.log(`MEMS1.${payloadB64}.${sigB64}`)
} else if (cmd === 'activate') {
  const url = arg('url', 'http://localhost:8080').replace(/\/$/, '')
  const installerKey = arg('installer-key')
  const licenseKey = arg('license')
  if (!installerKey || !licenseKey) {
    console.error('Usage: node scripts/license-tool.mjs activate --url http://localhost:8080 --installer-key <key> --license <MEMS1...>')
    process.exit(1)
  }
  const res = await fetch(`${url}/api/v1/installer/license/activate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Installer-Key': installerKey },
    body: JSON.stringify({ licenseKey }),
  })
  const text = await res.text()
  console.log(`HTTP ${res.status}:`, text)
  if (!res.ok) process.exit(1)
} else {
  console.log('Commands: keygen | sign | activate')
}

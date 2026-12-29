#!/usr/bin/env node
/**
 * Idempotent provisioning script for the 300 existing Demo Student profiles (DEMO-SV-001..300).
 * Uses official PeopleService REST API: POST /students/{id}/account
 * and activates each account's password to `123456abcdef` via /api/v1/auth/login + /change-password.
 *
 * Usage:
 *   node scripts/provision-300-student-accounts.mjs
 */

const BASE = process.env.MEMS_API_URL || 'http://localhost:8080'
const OWNER_USER = process.env.DEMO_OWNER_USER || 'owner'
const OWNER_PASS = process.env.DEMO_OWNER_PASS || '123456'
const DEMO_STUDENT_PASS = process.env.DEMO_STUDENT_PASS || '123456abcdef'

async function req(method, path, body, bearerToken = '') {
  const headers = { 'Content-Type': 'application/json' }
  if (bearerToken) headers.Authorization = `Bearer ${bearerToken}`
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  if (!res.ok) {
    throw new Error(`${method} ${path} -> HTTP ${res.status}: ${text.slice(0, 300)}`)
  }
  return data
}

async function main() {
  const login = await req('POST', '/api/v1/auth/login', {
    username: OWNER_USER,
    password: OWNER_PASS,
  })
  const ownerToken = login.accessToken || login.data?.accessToken
  if (!ownerToken) throw new Error('OWNER login did not return accessToken')
  console.log('✓ Logged in as OWNER')

  const allStudents = []
  for (let page = 1; page <= 10; page++) {
    const res = await req('GET', `/students?page=${page}&size=100`, null, ownerToken)
    const items = res.items || []
    allStudents.push(...items)
    if (items.length < 100) break
  }
  console.log(`✓ Loaded ${allStudents.length} student profiles`)

  let alreadyHadAccount = 0
  let accountsCreated = 0
  let passwordsActivated = 0
  let errors = 0

  for (const stu of allStudents) {
    if (stu.accountCreatedAt) {
      alreadyHadAccount++
      continue
    }
    try {
      const acc = await req('POST', `/students/${stu.id}/account`, null, ownerToken)
      accountsCreated++
      const stuLogin = await req('POST', '/api/v1/auth/login', {
        username: acc.username,
        password: acc.temporaryPassword,
      })
      const stuToken = stuLogin.accessToken || stuLogin.data?.accessToken
      await req(
        'POST',
        '/api/v1/auth/change-password',
        {
          currentPassword: acc.temporaryPassword,
          newPassword: DEMO_STUDENT_PASS,
        },
        stuToken,
      )
      passwordsActivated++
      if (accountsCreated % 50 === 0) {
        console.log(`  ... provisioned ${accountsCreated} student accounts so far`)
      }
    } catch (err) {
      errors++
      console.error(`  ! Failed for ${stu.studentCode} (${stu.id}): ${err.message}`)
    }
  }

  console.log('\n=== 300 STUDENT ACCOUNT PROVISIONING SUMMARY ===')
  console.log(
    JSON.stringify(
      {
        totalStudents: allStudents.length,
        alreadyHadAccount,
        accountsCreated,
        passwordsActivated,
        errors,
      },
      null,
      2,
    ),
  )
  if (errors > 0) process.exit(1)
}

main().catch((err) => {
  console.error('PROVISIONING FAILED:', err)
  process.exit(1)
})

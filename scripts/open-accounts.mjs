import { chromium } from 'playwright'

const LOGIN_URL = process.env.MEMS_LOGIN_URL || 'http://localhost:5173/dang-nhap'
const LOGIN_TIMEOUT_MS = 10_000

// Selector lấy trực tiếp từ frontend/src/features/auth/pages/login-page.tsx
const SELECTORS = {
  username: '#username',
  password: '#password',
  submit: 'form button[type="submit"]',
}

const ACCOUNTS = [
  { label: 'OWNER', username: 'owner', password: '123456' },
  { label: 'MANAGER (Giáo vụ)', username: 'giaovu01', password: '123456abcdef' },
  { label: 'STAFF (Giáo vụ)', username: 'giaovu02', password: '123456abcdef' },
  { label: 'MANAGER (CTHSSV)', username: 'cthssv01', password: '123456abcdef' },
  { label: 'STAFF (CTHSSV)', username: 'cthssv02', password: '123456abcdef' },
  { label: 'MANAGER (Kỹ thuật)', username: 'kythuat01', password: '123456abcdef' },
  { label: 'STAFF (Kỹ thuật)', username: 'kythuat02', password: '123456abcdef' },
  { label: 'MANAGER (CSVC)', username: 'csvc01', password: '123456abcdef' },
  { label: 'STAFF (CSVC)', username: 'csvc02', password: '123456abcdef' },
  { label: 'TEACHER (Cơ hữu)', username: 'demo_gv01', password: '123456abcdef' },
  { label: 'TEACHER (Thỉnh giảng)', username: 'demo_gv04', password: '123456abcdef' },
  { label: 'STUDENT', username: 'sv001@student.mems.edu.vn', password: '123456abcdef' },
]

async function main() {
  console.log(`=== MEMS Auto Login (${ACCOUNTS.length} tài khoản) ===`)
  console.log(`URL: ${LOGIN_URL}\n`)

  const browser = await chromium.launch({
    headless: false,
  })

  const contexts = []
  let successCount = 0
  let failCount = 0

  for (let i = 0; i < ACCOUNTS.length; i += 1) {
    const account = ACCOUNTS[i]
    const indexLabel = `[${i + 1}/${ACCOUNTS.length}]`
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    })
    contexts.push(context)

    const page = await context.newPage()
    try {
      await page.goto(LOGIN_URL, { waitUntil: 'domcontentloaded', timeout: LOGIN_TIMEOUT_MS })
      await page.waitForSelector(SELECTORS.username, { state: 'visible', timeout: LOGIN_TIMEOUT_MS })

      await page.fill(SELECTORS.username, account.username)
      await page.fill(SELECTORS.password, account.password)
      await page.click(SELECTORS.submit)

      await page.waitForURL(
        (url) => !url.pathname.endsWith('/dang-nhap'),
        { timeout: LOGIN_TIMEOUT_MS },
      )

      successCount += 1
      console.log(`${indexLabel} [OK]   ${account.label} | ${account.username} -> ${page.url()}`)
    } catch (err) {
      failCount += 1
      const reason = err instanceof Error ? err.message.split('\n')[0] : String(err)
      console.error(`${indexLabel} [FAIL] ${account.label} | ${account.username} -> ${reason}`)
    }
  }

  console.log(`\nHoàn tất: ${successCount} thành công, ${failCount} thất bại.`)
  console.log('Các cửa sổ trình duyệt đang được giữ mở. Đóng trình duyệt hoặc nhấn Ctrl+C để thoát script.')

  await new Promise((resolve) => {
    browser.on('disconnected', resolve)
    process.on('SIGINT', resolve)
    process.on('SIGTERM', resolve)
  })
}

main().catch((err) => {
  console.error('Lỗi khởi chạy Playwright:', err)
  process.exit(1)
})

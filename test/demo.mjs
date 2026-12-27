// The public sample box at /demo, signed out, in a real browser. It must work with no backend at all, so every request
// to the Data API or auth is counted and has to stay at zero.
// Run: node test/demo.mjs [baseUrl]. Screenshots land in test/shots/.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const BASE = process.argv[2] || 'http://localhost:5173'
const SHOTS = new URL('./shots/', import.meta.url).pathname
mkdirSync(SHOTS, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })

async function walk(name, viewport) {
  const p = await (await browser.newContext({ viewport })).newPage()
  const errors = [], backendCalls = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('request', r => { if (/\/(rest|auth)\//.test(new URL(r.url()).pathname)) backendCalls.push(r.url()) })

  await p.goto(`${BASE}/demo`)
  await p.getByRole('heading', { name: "Grandma's Michigan recipe box" }).waitFor()
  assert.equal(await p.locator('.card-tile').count(), 5)
  await p.waitForFunction(() => [...document.querySelectorAll('.card-tile img')].every(i => i.complete && i.naturalWidth > 0))
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  assert.ok(overflow <= 0, `${name}: page is ${overflow}px wider than the screen`)
  await p.screenshot({ path: `${SHOTS}demo-${name}-box.png`, fullPage: true })

  await p.getByLabel('Search the cards').fill('molasses')
  assert.equal(await p.locator('.card-tile').count(), 1)
  await p.getByLabel('Search the cards').fill('zucchini')
  await p.getByText('No card mentions').waitFor()
  await p.getByLabel('Search the cards').fill('')

  await p.getByRole('link', { name: /Apple Cake/ }).click()
  await p.getByRole('heading', { name: 'Apple Cake' }).waitFor()
  await p.getByText('The back of this card is where the glaze is.', { exact: false }).waitFor()
  const front = await p.locator('.card-photo img').getAttribute('src')
  await p.getByRole('tab', { name: 'Back' }).click()
  assert.notEqual(await p.locator('.card-photo img').getAttribute('src'), front, 'the Back tab shows the other side')
  assert.equal(await p.getByRole('button', { name: /edit|remove|share|add/i }).count(), 0, 'the sample box is read only')
  await p.screenshot({ path: `${SHOTS}demo-${name}-card.png`, fullPage: true })

  await p.goto(`${BASE}/demo/print`)
  await p.getByRole('heading', { name: 'Recipes' }).waitFor()
  assert.equal(await p.locator('.recipe-page').count(), 5)
  await p.getByRole('link', { name: 'Back to the box' }).click()
  await p.waitForURL('**/demo')

  await p.goto(`${BASE}/demo/not-a-card`)
  await p.getByText('This card is not in the box.').waitFor()
  assert.deepEqual(backendCalls, [], 'the sample box never calls the backend')

  await p.goto(BASE)
  await p.getByRole('link', { name: 'Look inside a sample box' }).click()
  await p.waitForURL('**/demo')
  await p.getByRole('link', { name: 'Start your own box' }).click()
  await p.getByRole('heading', { name: 'Open your box' }).waitFor()
  await p.screenshot({ path: `${SHOTS}demo-${name}-welcome.png`, fullPage: true })
  assert.deepEqual(errors, [])
}

try {
  await Promise.all([walk('desktop', { width: 1280, height: 900 }), walk('phone', { width: 390, height: 844 })])
  console.log('DEMO PASS')
} finally { await browser.close() }

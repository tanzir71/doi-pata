// Run against the built game under a subdirectory, including its production service worker.
import { chromium, firefox, webkit } from 'playwright'
import { mkdirSync } from 'node:fs'
import { preview } from 'vite'
import assert from 'node:assert/strict'
mkdirSync('.qa', { recursive: true })
const server = await preview({ base: '/doi-pata/', preview: { port: 4372, host: '127.0.0.1', open: false } })
const url = process.env.GAME_URL || server.resolvedUrls.local[0]
const engines = { chromium, firefox, webkit }
const seconds = Number(process.env.SECONDS_TO_PLAY ?? 60)
const source = process.env.ENGINE || 'chromium'
async function journey(phone) {
  const name = source + (phone ? '-phone' : '-desktop'),
    errors = []
  const browser = await (engines[source] || chromium).launch({
    ...(source === 'chromium' ? { channel: 'chromium' } : {}),
    ...(source === 'edge' || source === 'chrome' ? { channel: source === 'edge' ? 'msedge' : 'chrome' } : {}),
    args: engines[source] && source !== 'chromium' ? [] : ['--enable-gpu', '--enable-unsafe-swiftshader'],
  })
  try {
    const p = await browser.newPage({
      viewport: phone ? { width: 844, height: 390 } : { width: 1440, height: 810 },
      isMobile: phone && source !== 'firefox',
      hasTouch: phone,
    })
    p.setDefaultTimeout(45000)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(name, e.message)
    })
    p.on('console', (e) => {
      if (e.type() === 'error') {
        console.log(name, e.text().slice(0, 300))
        errors.push(e.text())
      }
    })
    const button = (k) => p.locator('[data-act="' + k + '"]').first()
    const use = async (k) => {
      await button(k)[phone ? 'tap' : 'click']()
    }
    const shot = async (id) => {
      await p.screenshot({ path: '.qa/' + name + '-' + id + '.png' })
      assert(await p.locator('.mark').isVisible())
    }
    await p.goto(url)
    await button('new').waitFor()
    await shot('title')
    await use('new')
    await shot('setup')
    if (phone) await use('who-f')
    await use('start')
    await button('light').waitFor()
    await shot('batch')
    await use('light')
    await button('f').waitFor()
    await use('f')
    await shot('night')
    const size = await p.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((e) => e.initiatorType !== 'other')
        .reduce((n, e) => n + e.encodedBodySize, 0),
    )
    console.log(name, 'first view', size)
    assert(size < 5e6)
    const started = Date.now()
    while (Date.now() - started < seconds * 1000) {
      const label = await button(' ').innerText()
      if (!label.includes('Tend')) await use(' ')
      await p.waitForTimeout(300)
    }
    const state = () =>
      p.evaluate(() =>
        JSON.parse(
          ['a', 'b']
            .map((id) => JSON.parse(localStorage.getItem('doi-pata.run.' + id)))
            .filter(Boolean)
            .sort((a, b) => b.n - a.n)[0].body,
        ),
      )
    await p.reload()
    await button('resume').waitFor()
    const before = await state()
    assert.equal(before.run.who, phone ? 'f' : 'm')
    assert(before.karai.pans[0].t > 0)
    await use('resume')
    await button('play').waitFor()
    await shot('pause')
    await use('play')
    await button('f').waitFor()
    const after = await state()
    assert.deepEqual(before.karai, after.karai)
    assert.equal(before.run.money, after.run.money)
    console.log(
      name,
      'resumed after',
      seconds,
      'wall seconds at',
      after.karai.pans[0].t.toFixed(1),
      'simulation seconds',
    )
    if (source === 'chromium') {
      await p.evaluate(() =>
        Promise.race([
          navigator.serviceWorker.ready.then(() => true),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Offline cache did not finish installing')), 90000),
          ),
        ]),
      )
      await p.context().setOffline(true)
      await p.reload()
      await button('resume').waitFor()
      await use('resume')
      await button('play').waitFor()
      await use('play')
      await button('f').waitFor()
      console.log(name, 'offline resume OK')
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
try {
  for (const mode of (process.env.SIZES || 'desktop,phone').split(',')) await journey(mode === 'phone')
} finally {
  await server.close()
}

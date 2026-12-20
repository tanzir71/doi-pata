import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { makeSaves } from '../src/jobs/save.ts'
import { round, morning, market } from '../src/sim/market.ts'
import { walkState } from '../src/sim/street.ts'
import { events } from '../src/sim/events.ts'
const town = JSON.parse(readFileSync('public/world/town.json', 'utf8'))
const server = await preview({ base: '/doi-pata/', preview: { host: '127.0.0.1', port: 4387 } })
const url = server.resolvedUrls.local[0]
mkdirSync('.qa', { recursive: true })
const b = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
async function runTest(phone) {
  const name = phone ? 'phone' : 'desktop'
  const p = await b.newPage({
    viewport: phone ? { width: 844, height: 390 } : { width: 1440, height: 810 },
    hasTouch: phone,
    isMobile: phone,
    serviceWorkers: 'block',
  })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.setDefaultTimeout(60000)
  // Count WebGL draw submissions including shadows, without changing renderer parameters.
  await p.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype
    let draw = 0,
      tris = 0,
      prev = 0
    window.metrics = []
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const orig = proto[name]
      proto[name] = function (...args) {
        draw++
        if (args[0] === 4)
          tris +=
            (args[name.startsWith('drawArrays') ? 2 : 1] * (name.endsWith('Instanced') ? args.at(-1) : 1)) / 3
        return orig.apply(this, args)
      }
    }
    function tick(ms) {
      if (draw) window.metrics.push({ draw, tris, ms: ms - prev })
      prev = ms
      draw = tris = 0
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  const click = async (k) =>
    p
      .locator('[data-act="' + k + '"]')
      .first()
      [phone ? 'tap' : 'click']()
  const ui = (k) =>
    p
      .locator('[data-act="' + k + '"]')
      .first()
      .waitFor({ state: 'visible' })
  const shot = async (id) => {
    await p.screenshot({ path: '.qa/' + name + '-' + id + '.png' })
    assert(await p.locator('.mark').isVisible())
  }
  const current = () =>
    p.evaluate(() =>
      JSON.parse(
        ['a', 'b']
          .map((k) => JSON.parse(localStorage.getItem('doi-pata.run.' + k)))
          .filter(Boolean)
          .sort((a, b) => b.n - a.n)[0].body,
      ),
    )
  await p.goto(url)
  await ui('new')
  const r = round(town, phone ? 'f' : 'm', 'spring', 'round-1234'),
    day = morning(r, town),
    sale = market(),
    walk = walkState(r)
  const store = new Map()
  const save = makeSaves({
    getItem: (k) => store.get(k),
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  })
  const start = async (data) => {
    // Leave live gameplay first so pagehide cannot overwrite the next fixture.
    await p.goto(url)
    await ui('new')
    save.saveRun(data)
    await p.evaluate(
      (entries) => {
        localStorage.clear()
        for (const [k, v] of entries) localStorage.setItem(k, v)
      },
      [...store],
    )
    await p.reload()
    await ui('resume')
    await click('resume')
    await click('play')
    await ui('e')
    await p.waitForFunction(() => document.querySelector('#notice').textContent === 'Go')
  }
  await start({ run: r, screen: 'day', walk, sale, day, fx: events() })
  await shot('walk')
  if (phone) {
    await p.mouse.move(72, 309)
    await p.mouse.down()
    await p.mouse.move(36, 311)
    await p.waitForTimeout(1600)
    await p.mouse.up()
  } else {
    await p.keyboard.down('a')
    await p.waitForTimeout(1800)
    await p.keyboard.up('a')
  }
  await p.keyboard.press('Escape')
  await ui('play')
  const moved = await current()
  assert(moved.run.stats.metres > 0)
  await p.reload()
  await click('resume')
  await ui('play')
  assert.deepEqual((await current()).run.pose, moved.run.pose)
  await click('play')
  await ui('e')
  await p.waitForFunction(() => document.querySelector('#notice').textContent === 'Go')
  await click('chart')
  await shot('chart')
  await click('m')
  await click('e')
  await ui('cover-pots')
  const metrics = await p.evaluate(() => window.metrics.slice(-40))
  console.log(
    name,
    'peak calls',
    Math.max(...metrics.map((v) => v.draw)),
    'peak tris',
    Math.max(...metrics.map((v) => v.tris)),
    'fps',
    Math.round((1000 * metrics.length) / metrics.reduce((a, q) => a + q.ms, 0)),
  )
  const pot = r.stock[0]
  console.log('seeding sale', pot.kind, pot.size)
  walk.down = true
  sale.queue.push({
    id: 'test-1',
    who: 'farmer',
    kind: pot.kind,
    size: pot.size,
    status: 'waiting',
    tie: false,
    n: 2,
    wait: 100,
    patienceS: 100,
    time: 0,
    odd: 0,
    tasted: false,
    x: r.pose.x - 1,
    z: r.pose.z - 1,
  })
  await start({ run: r, screen: 'day', walk, sale, day, fx: events() })
  await ui('enter')
  await shot('sell')
  await click('enter')
  console.log('sale result', await p.locator('#notice').textContent())
  await p.waitForFunction(() => document.querySelector('#notice').textContent.includes('Tk'), null, {
    timeout: 5000,
  })
  await p.keyboard.press('Escape')
  await ui('play')
  const first = await current()
  assert.equal(first.run.stats.pots, 1)
  assert.equal(first.sale.queue[0].n, 1)
  await p.reload()
  await click('resume')
  await ui('play')
  const second = await current()
  assert.deepEqual(first.run.stock, second.run.stock)
  assert.equal(first.run.money, second.run.money)
  await click('close')
  await ui('next')
  await shot('close')
  const [download] = await Promise.all([p.waitForEvent('download'), click('share')])
  await download.saveAs('.qa/' + name + '-share.png')
  await click('next')
  await ui('take')
  await shot('board')
  await click('bazar')
  await shot('bazar')
  assert.deepEqual(errors, [])
  await p.close()
  console.log(name, 'walk and sale saves, PNG and board OK')
}
try {
  for (const phone of [false, true]) await runTest(phone)
  const p = await b.newPage()
  await p.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('disabled')
      },
    }),
  )
  await p.goto(url)
  await p.getByText(/Storage blocked/).waitFor()
  await p.locator('[data-act=new]').click()
  await p.locator('[data-act=start]').click()
  await p.locator('[data-act=light]').waitFor()
  console.log('blocked storage OK')
} finally {
  await b.close()
  await server.close()
}

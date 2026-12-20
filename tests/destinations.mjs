import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { makeSaves } from '../src/jobs/save.ts'
import { makePlans } from '../src/jobs/generator.ts'
import { round, market } from '../src/sim/market.ts'
import { batch } from '../src/sim/night.ts'
import { walkState } from '../src/sim/street.ts'
import { events } from '../src/sim/events.ts'
import { UPGRADES } from '../src/tuning.ts'
const town = JSON.parse(readFileSync('public/world/town.json', 'utf8'))
const server = await preview({ base: '/doi-pata/', preview: { host: '127.0.0.1', port: 4390 } })
mkdirSync('.qa', { recursive: true })
const b = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
try {
  for (const name of ['wedding', 'sherpur', 'mela', 'coach', 'van', 'shop']) {
    const mode = ['van', 'shop'].includes(name)
    const r = round(town, 'f', 'spring', 'trips')
    r.own = Object.keys(UPGRADES)
    let job
    do {
      job = makePlans(town, r, r.day)
      if (mode || job.plans[2].type === name) break
      r.day++
      assert(r.day < 500)
    } while (true)
    const plan = job.plans[mode ? 0 : 2],
      day = job.day
    const karai = batch(r, day, plan)
    r.stock = Array.from({ length: 36 }, (_, serial) => ({
      kind: plan.order?.kind || 'lal',
      size: plan.order?.size || 'sora',
      serial,
      state: 'firm',
      age: 0,
    }))
    r.state = 'day'
    const values = new Map()
    const saves = makeSaves({
      getItem: (k) => values.get(k),
      setItem: (k, v) => values.set(k, v),
      removeItem: (k) => values.delete(k),
    })
    saves.saveRun({
      run: r,
      screen: 'load',
      day,
      sale: market(),
      walk: walkState(r),
      karai,
      fx: events(),
      plans: job.plans,
    })
    const p = await b.newPage({ serviceWorkers: 'block', viewport: { width: 1100, height: 630 } })
    await p.addInitScript(
      (items) => {
        for (const [key, value] of items) localStorage.setItem(key, value)
      },
      [...values],
    )
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(name, e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.log(name, m.text())
      }
    })
    const ui = (k) => p.locator('[data-act="' + k + '"]').first()
    await p.goto(server.resolvedUrls.local[0])
    await ui('resume').click()
    await ui('play').click()
    if (mode) await ui(name).click()
    await ui('walk').click()
    if (plan.far) await ui('skip').click()
    await ui('c').waitFor()
    if (plan.order) {
      await ui('h').click()
      await p.waitForFunction(() => document.getElementById('notice').innerText.includes('counted'))
    }
    await p.waitForTimeout(1500)
    await p.screenshot({ path: '.qa/job-' + name + '.png' })
    await p.keyboard.press('Escape')
    await ui('close').click()
    await ui('next').click()
    if ((r.day + 1) % 8 === 0) await ui('next').click()
    await ui('take').click()
    await ui('light').waitFor()
    assert.deepEqual(errors, [])
    console.log(name, 'and return to town OK')
    await p.close()
  }
} finally {
  await b.close()
  await server.close()
}

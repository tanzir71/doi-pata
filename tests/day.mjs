// A whole first shift, starting with a fresh browser and the normal night clock.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
mkdirSync('.qa', { recursive: true })
const server = await preview({ base: '/doi-pata/', preview: { host: '127.0.0.1', port: 4388 } })
const b = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text())
    }
  })
  p.setDefaultTimeout(60000)
  const button = (a) => p.locator('[data-act="' + a + '"]').first()
  const use = (a) => button(a).click()
  const shot = async (name) => {
    await p.screenshot({ path: '.qa/full-' + name + '.png' })
    assert(await p.locator('.mark').isVisible())
  }
  await p.goto(process.env.GAME_URL || server.resolvedUrls.local[0])
  await use('new')
  await use('start')
  await use('kind-lal')
  await use('light')
  await use('f')
  const tend = async () => {
    if ((await button(' ').innerText()).includes('Tend')) await p.waitForTimeout(150)
    else await p.keyboard.press('Space')
  }
  for (const step of ['sugar', 'colour']) {
    const deadline = Date.now() + 180000
    while (!(await button('e').getAttribute('class')).includes('p-mustard')) {
      assert(Date.now() < deadline, 'Stuck before ' + step)
      await tend()
    }
    await shot(step)
    await p.keyboard.press('e')
    if (step === 'sugar') await p.getByText('Darkening', { exact: true }).waitFor()
    console.log(step, 'OK')
  }
  await button('g').waitFor()
  await p.keyboard.down('g')
  await p.waitForFunction(() => document.querySelector('[data-act=" "]')?.innerText.includes('Add beej'))
  await p.keyboard.up('g')
  await p.keyboard.press('b')
  await p.getByText('Pouring', { exact: true }).waitFor()
  if (await button(' ').isVisible()) {
    await p
      .getByText(/Top up · Space/)
      .waitFor({ timeout: 18000 })
      .then(() => p.keyboard.press('Space'))
      .catch(() => {})
  }
  await use('cover')
  await use('lift')
  await button('load').waitFor()
  await shot('dawn')
  console.log('dawn', await p.locator('main').innerText())
  await use('load')
  await button('walk').waitFor()
  await shot('load')
  await use('walk')
  await button('e').waitFor()
  await p.keyboard.down('ArrowLeft')
  await p.waitForTimeout(2600)
  await p.keyboard.up('ArrowLeft')
  await shot('street')
  await use('e')
  await button('cover-pots').waitFor()
  await use('c')
  await use('more-lal')
  await use('c')
  await shot('slate-done')
  await p.keyboard.press('Escape')
  await use('close')
  await use('next')
  await use('3')
  await use('take')
  await button('light').waitFor()
  await shot('second-batch')
  assert.deepEqual(errors, [])
  console.log('full shift OK')
} finally {
  await b.close()
  await server.close()
}

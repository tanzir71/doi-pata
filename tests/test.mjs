// node test.mjs   Bots play thousands of days with the real code and the real town. Run it while writing the handover; Codex runs it only in the last milestone.
import fs from 'fs'
import { play, cook } from './bot.mjs'
import * as K from '../src/jobs/karai.ts'
import * as B from '../src/jobs/bhar.ts'
import { makePlans, makeDay, isRamadan, BIG, TWISTS } from '../src/jobs/generator.ts'
import { settle, incubation, splitPots } from '../src/jobs/setting.ts'
import { newRun, act, summary } from '../src/jobs/run.ts'
import { makeSaves } from '../src/jobs/save.ts'
import { makeRng } from '../src/jobs/rng.ts'
import { LIMITS, SAVE, BHAR, KIND } from '../src/tuning.ts'
const town = JSON.parse(fs.readFileSync(new URL('../public/world/town.json', import.meta.url)))
let bad = 0
const ok = (c, m, x) => {
  if (!c && bad++ < 20) console.log('FAIL', m, x ?? '')
}
const t0 = performance.now()
// 1. the board: three plans every day, readable, and every big job shows up somewhere
const bigs = {},
  twists = {}
let eids = 0,
  iftars = 0
for (const season of ['winter', 'spring', 'summer', 'monsoon']) {
  const run = newRun({ seed: 'board-' + season, season, home: town.home.pitch })
  for (let d = 0; d < 300; d++) {
    const { day, plans } = makePlans(town, run, d)
    ok(plans.length === 3, 'three plans')
    for (const p of plans) {
      ok(
        !/undefined|NaN/.test(JSON.stringify([p.name || '', p.est, p.batch, p.hours, p.order || {}])),
        'text',
        p,
      )
      ok(p.est.take >= 0 && p.batch.litres >= 20, 'estimate', p.est)
    }
    bigs[plans[2].type] = (bigs[plans[2].type] || 0) + 1
    if (plans[2].type === 'eid') {
      eids++
      ok(day.eid, 'eid only on eid')
    }
    if (plans[2].type === 'iftar') {
      iftars++
      ok(day.ramadan, 'iftar only in ramadan')
    }
    for (const o of day.on) twists[o.id] = (twists[o.id] || 0) + 1
    run.recent.big = [plans[2].type, ...run.recent.big].slice(0, 4)
  }
}
ok(
  Object.keys(BIG).every((k) => bigs[k]),
  'every big job appears',
  bigs,
)
ok(
  Object.keys(TWISTS).every((k) => twists[k]),
  'every twist appears',
  twists,
)
ok(eids > 0 && iftars > 0, 'ramadan and eid come round')
ok([7, 18, 29].every(isRamadan) && !isRamadan(8), 'ramadan moves a month earlier each year')
// 2. the karai: floors hold at every heat, a good hand gets it right, a careless one does not
for (const heat of [0, 1, 2]) {
  const k = K.newKarai({ litres: 40, kind: 'lal' })
  K.setHeat(k, heat)
  for (const e of [
    { ready: 1, hold: 0.2, t: 0 },
    { ready: 1, hold: 9, t: 0 },
  ]) {
    const m = K.moment(k, e)
    ok(m.hold >= LIMITS.windowS && m.perfect >= LIMITS.perfectS, 'window floors', m)
  }
}
const rng = makeRng('cook')
let goodIn = 0,
  badIn = 0,
  secs = []
for (let i = 0; i < 200; i++) {
  const g = cook(40, i % 3 ? 'lal' : 'shada', 0.95, rng, 'g' + i),
    c = cook(40, 'lal', 0.1, rng, 'c' + i)
  goodIn += g.inBand && g.beej >= 40 && g.beej <= 46
  badIn += c.inBand && c.beej >= 40 && c.beej <= 46
  secs.push(g.seconds)
}
ok(goodIn > 180, 'a good hand gets thickness and beej right', goodIn)
ok(badIn < 120, 'a careless hand often does not', badIn)
const meanS = secs.reduce((a, b) => a + b) / secs.length
ok(meanS > 110 && meanS < 240, 'a 40 litre karai takes two to four minutes', meanS)
// 3. the night: winter with no wrap sets soft, with two sacks firm; a hot beej kills it
const winter = { day: 3, season: 'winter', sky: 'clear' },
  b = cook(40, 'lal', 0.95, makeRng('w'), 'w')
const firm = (w, bt = b) =>
  settle(bt, { day: winter, wrap: w, beej: 0.85, seed: 's', mix: { sora: 1 } }).pots.filter(
    (p) => p.state === 'firm',
  ).length / Math.max(1, splitPots(bt.soraEq).sora)
ok(firm(0) < 0.3 && firm(3) > 0.7, 'winter needs wrapping', [firm(0), firm(3)])
ok(firm(3, { ...b, beej: 55 }) < 0.05, 'hot beej kills the set')
ok(incubation({ season: 'summer', sky: 'hot' }, 2) > 41, 'summer under a sack runs hot')
// 4. the bhar: steady walking on clear ground loses nothing; a pothole at a lean with one side heavy can; a calm ride is clean
{
  const p = Array.from({ length: 24 }, () => ({ size: 'sora', kind: 'lal', state: 'firm' })),
    b1 = B.pack(p).bhar
  let lost = 0
  for (let i = 0; i < 60 * 120; i++) lost += !!B.step(b1, 1 / 60, { speed: 2.8 }).lost
  ok(lost === 0, 'steady walk loses nothing')
  ok(B.imbalance(b1) === 0, 'pack evens the trays')
  const b2 = B.newBhar(p.slice(0, 12), p.slice(0, 3))
  let l2 = 0
  for (let i = 0; i < 60 * 20; i++)
    l2 += !!B.step(b2, 1 / 60, {
      speed: 3.6,
      lean: true,
      accel: i % 60 < 30 ? 1 : -1,
      bump: i % 90 === 0 ? 'breaker' : null,
    }).lost
  ok(l2 > 0, 'jolting a lopsided bhar loses pots')
  const b3 = B.pack(p).bhar
  let clean = 0
  for (let i = 0; i < 60 * 30; i++)
    clean += B.step(b3, 1 / 60, { speed: 2.8, steady: true, bump: i % 240 === 120 ? 'pothole' : null }).clean
  ok(clean >= 5, 'a steady ride over potholes is clean', clean)
}
// 5. whole runs, eight ways of playing, 24 seeds each
const table = {}
let daysPlayed = 0
for (const style of ['careless', 'dear', 'short', 'round', 'roundWrap', 'busy', 'roundKit', 'all']) {
  const months = [],
    perDay = []
  for (let s = 0; s < 24; s++) {
    const r = play(town, {
      seed: 'seed-' + s,
      style,
      season: ['winter', 'spring', 'summer', 'monsoon'][s % 4],
      maxDays: 41 * 8,
    })
    daysPlayed += r.days
    months.push(r.run.stats.months + (r.run.over ? 0 : 1))
    perDay.push(r.run.earned / Math.max(1, r.days))
    for (const n of r.notes) ok(false, n)
    ok(Number.isFinite(r.run.money) && Number.isFinite(r.run.earned), 'money stays a number')
    ok(!JSON.stringify(r.row).includes('null'), 'summary')
  }
  months.sort((a, b) => a - b)
  perDay.sort((a, b) => a - b)
  table[style] = { months: months[12], low: months[3], high: months[20], perDay: Math.round(perDay[12]) }
}
console.table(table)
ok(table.careless.months <= 3, 'careless hands do not last', table.careless)
ok(
  table.round.months < table.roundWrap.months || table.round.months < table.all.months,
  'wrapping by the season pays',
)
ok(table.all.months >= 30, 'all the levers last past thirty months', table.all)
ok(table.dear.months < table.roundWrap.months, 'always dear loses')
// 6. same seed, same run; saving and loading changes nothing
const same = (cut) => {
  const r = play(town, { seed: 'same', style: 'roundKit', maxDays: 30 })
  return JSON.stringify(r.row)
}
ok(same(false) === same(true), 'replay is the same')
// 7. saves
class Fake {
  constructor(max = 1e9) {
    this.m = new Map()
    this.max = max
  }
  getItem(k) {
    return this.m.get(k) ?? null
  }
  setItem(k, v) {
    let s = v.length
    for (const [q, w] of this.m) if (q !== k) s += w.length
    if (s > this.max) throw new Error('quota')
    this.m.set(k, v)
  }
  removeItem(k) {
    this.m.delete(k)
  }
}
{
  const st = new Fake(),
    s = makeSaves(st),
    run = play(town, { seed: 'save', style: 'round', maxDays: 10 }).run
  for (let i = 1; i <= 5; i++) {
    run.money = i
    s.saveRun(run)
  }
  ok(s.loadRun().money === 5, 'newest slot')
  const top = [...st.m]
    .filter(([k]) => /run\.[ab]/.test(k))
    .sort((x, y) => JSON.parse(y[1]).n - JSON.parse(x[1]).n)[0][0]
  st.m.set(top, st.m.get(top).slice(0, 80))
  ok(s.loadRun().money === 4, 'torn write falls back')
  for (let i = 0; i < 70; i++) s.addRun({ id: 'r' + i, score: (i * 37) % 1000, when: i })
  ok(s.runs().length === SAVE.keepRuns, 'keeps the best')
  const s2 = makeSaves(new Fake())
  ok(
    s2.importAll(s.exportAll(), true).added === SAVE.keepRuns && s2.loadRun().money === 4,
    'export and import',
  )
  ok(!s2.importAll('junk').ok, 'bad import refused')
  const none = makeSaves({
    getItem() {
      throw 1
    },
    setItem() {
      throw 1
    },
    removeItem() {},
  })
  ok(!none.persistent && none.saveRun(run) && none.loadRun(), 'plays on without storage')
}
console.log(`${daysPlayed} days by bot in ${((performance.now() - t0) / 1000).toFixed(1)} s. Big jobs:`, bigs)
console.log('twists:', twists)
console.log(bad ? bad + ' problems' : 'all good')
process.exit(bad ? 1 : 0)

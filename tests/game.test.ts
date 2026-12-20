import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newRun, act } from '../src/jobs/run'
import { makeDay, makePlans } from '../src/jobs/generator'
import { makeSaves } from '../src/jobs/save'
import { newKarai, tick, press, takeOff, stopShade, addBeej, result, urgent } from '../src/jobs/karai'
import { pack, imbalance, step } from '../src/jobs/bhar'
import { settle } from '../src/jobs/setting'
import { tickNight, batch } from '../src/sim/night'
import { repair, market, serve, markTie, tickTie } from '../src/sim/market'
import { walkState } from '../src/sim/street'
import { readFileSync } from 'node:fs'
const town = JSON.parse(readFileSync('public/world/town.json', 'utf8'))
const make = () => newRun({ home: town.home.pitch, seed: 'bee-47', season: 'spring' })
const pot = () => ({ kind: 'lal' as const, size: 'sora' as const, state: 'firm', age: 0 })
test('24 sockets, no excess and no losses on a steady route', () => {
  const { bhar, left } = pack(Array.from({ length: 39 }, pot))
  assert.equal(imbalance(bhar), 0)
  assert.equal(left.length, 15)
  for (let i = 0; i < 18000; i++)
    step(bhar, 1 / 60, { steady: true, speed: 2.8, bump: i % 300 === 0 ? 'breaker' : null })
  assert.equal(bhar.lost.length, 0)
})
test('careful karai at 60 Hz, including a save halfway through', () => {
  let k = newKarai({ kind: 'lal', litres: 40 })
  for (let i = 0; i < 12000 && k.phase !== 'done'; i++) {
    tick(k, 1 / 60, { fan: true })
    if (i === 2400) k = JSON.parse(JSON.stringify(k))
    const event = urgent(k)
    if (event?.id) press(k, event.id)
    if (k.phase === 'reduce' && k.left <= 0.59) takeOff(k)
    if (k.phase === 'shade' && k.colour >= 1) stopShade(k)
    if (k.phase === 'cool' && k.temp <= 43) addBeej(k)
  }
  assert.equal(k.phase, 'done')
  const b = result(k)
  assert(b.inBand && b.topUp && b.beej >= 40 && b.beej <= 46)
  for (const [season, wrap] of Object.entries({ winter: 3, spring: 2, summer: 0, monsoon: 0 })) {
    const day = { ...makeDay(make()), season, sky: 'clear' }
    for (const beej of [43, 55]) {
      let firm = 0,
        total = 0
      for (let i = 0; i < 100; i++) {
        const { pots } = settle({ ...b, beej }, { day, wrap, beej: 0.8, seed: String(i) })
        firm += pots.filter((p) => p.state === 'firm').length
        total += pots.length
      }
      console.log(season, beej, firm / total)
      assert(beej === 55 ? firm / total < 0.05 : firm / total >= 0.7)
    }
  }
})
test('missing the cooling window cannot strand the player in pour', () => {
  const r = make(),
    { day, plans } = makePlans(town, r),
    n = batch(r, day, plans[0])
  const k = newKarai({ kind: 'tok', litres: 30 })
  n.pans.push(k)
  k.phase = 'cool'
  k.temp = 34
  for (let i = 0; i < 3600; i++) if (tickNight(n, r, false, 1 / 60, () => {})) break
  assert(k.pots > 0)
  assert.equal(k.phase, 'done')
})
test('sweet doi turns and sours in heat, tok does not', () => {
  const r = make(),
    { day, plans } = makePlans(town, r)
  act.choose(r, plans[0])
  act.begin(r)
  r.stock = [pot(), { ...pot(), kind: 'tok' }]
  day.temp = 35
  for (let i = 0; i < 5; i++) act.hourPasses(r, day)
  assert.equal(r.stock[0].state, 'turning')
  for (let i = 0; i < 3; i++) act.hourPasses(r, day)
  assert.equal(r.stock[0].state, 'sour')
  assert.equal(r.stock[1].state, 'firm')
})
test('restore a mid-sale tray, tie and earn once even with storage blocked', () => {
  const r = make(),
    { day, plans } = makePlans(town, r)
  act.choose(r, plans[0])
  act.begin(r)
  r.stock = [{ ...pot(), serial: 1 }]
  r.pose = { x: 0, z: 0, yaw: 0 }
  const m = walkState(r),
    s = market()
  m.down = true
  s.queue.push({ kind: 'lal', size: 'sora', tie: true, n: 1, id: 'a', status: 'waiting' } as any)
  serve(r, day, m, s, () => {}, 'enter')
  const saves = makeSaves({
    getItem() {
      throw Error()
    },
    setItem() {
      throw Error()
    },
    removeItem() {},
  })
  saves.saveRun({ r, m, s })
  const data = saves.loadRun()
  assert(!saves.persistent)
  repair(data.m, data.r)
  for (let i = 0; i < 240; i++) {
    if (i % 51 === 0) markTie(data.s)
    tickTie(data.r, day, data.m, data.s, 1 / 60, () => {})
  }
  assert.equal(data.r.stock.length, 0)
  assert.equal(data.m.bhar.front.length, 0)
  assert.equal(data.r.stats.pots, 1)
  assert(data.r.money > r.money)
})

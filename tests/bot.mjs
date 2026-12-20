// The bot: plays whole runs with the real code. A skill and a way of playing. Used by test.mjs; Codex runs it only in the last milestone.
import { makeRng } from '../src/jobs/rng.ts'
import * as K from '../src/jobs/karai.ts'
import * as B from '../src/jobs/bhar.ts'
import { arrivals, buys, crowdAt, makePlans, pull, reasons, FAR } from '../src/jobs/generator.ts'
import { act, newRun, pick, summary } from '../src/jobs/run.ts'
import { incubation } from '../src/jobs/setting.ts'
import { BOARD, DAY, KARAI, KIND, LIMITS, SERVE, SIZE, SUBSTITUTE, UPGRADES } from '../src/tuning.ts'
/** Cook one karai with a bot's hands. skill 0..1: where in the good moment it presses, how close it gets the thickness, the shade and the beej. */
export function cook(litres, kind, skill, rng, seed = 'bot') {
  const k = K.newKarai({ litres, kind, seed })
  const target = (KIND[kind].reduce[0] + KIND[kind].reduce[1]) / 2 + rng.range(-1, 1) * (1 - skill) * 0.1,
    shadeT = (KIND[kind].colour ? 1 : 0.15) + rng.range(-1, 1) * (1 - skill) * 0.35,
    beejT = 43 + rng.range(-1, 1) * (1 - skill) * 9,
    plans = new Map()
  let t = 0,
    floor = Infinity
  while (k.phase !== 'done' && t < 900) {
    t += 0.1
    K.tick(k, 0.1, { fan: skill > 0.6 && k.phase === 'cool' })
    for (const e of k.events) {
      if (!plans.has(e.id))
        plans.set(e.id, rng.chance(0.25 + 0.75 * skill) ? rng.range(0, 1 - skill * 0.8) : 1.6)
      const m = K.moment(k, e)
      if (e.t >= e.ready + m.hold * plans.get(e.id)) {
        K.press(k, e.id)
        floor = Math.min(floor, m.hold, m.perfect / 0.5)
      }
    }
    if (k.phase === 'reduce' && k.left <= target) K.takeOff(k)
    if (k.phase === 'shade' && k.colour >= shadeT) K.stopShade(k)
    if (k.phase === 'cool' && k.temp <= beejT) K.addBeej(k)
  }
  return { ...K.result(k), seconds: Math.round(t), floor }
}
/** One way of playing. pick: which plan. litres: how much milk against the card. price: chalk marks. wrap: smart or always the dome. buys: upgrades in order. */
export const STYLES = {
  careless: { skill: 0.15, pick: 'any', litres: 1, price: 0, wrap: 'dome', buys: [] },
  dear: { skill: 0.7, pick: 'round', litres: 1, price: 3, wrap: 'smart', buys: [] },
  short: { skill: 0.7, pick: 'round', litres: 0.5, price: 0, wrap: 'smart', buys: [] },
  round: { skill: 0.7, pick: 'round', litres: 1, price: 0, wrap: 'dome', buys: [] },
  roundWrap: { skill: 0.7, pick: 'round', litres: 1, price: 0, wrap: 'smart', buys: [] },
  busy: { skill: 0.7, pick: 'busy', litres: 1, price: 0, wrap: 'smart', buys: [] },
  roundKit: {
    skill: 0.7,
    pick: 'round',
    litres: 1.1,
    price: 0,
    wrap: 'smart',
    buys: ['sacks', 'umbrella', 'bell', 'icebox', 'potter', 'chula'],
  },
  all: {
    skill: 0.85,
    pick: 'best',
    litres: 1.15,
    price: 1,
    wrap: 'smart',
    buys: ['sacks', 'bell', 'umbrella', 'lactometer', 'icebox', 'potter', 'chula'],
  },
}
/** Play a whole run, or maxDays. Returns { run, days, checks } where checks is a list of problems the test reports. */
export function play(town, { seed, style = 'round', maxDays = 400, season = 'winter' }) {
  const S = STYLES[style],
    rng = makeRng(`bot:${seed}:${style}`),
    home = town.home.pitch,
    run = newRun({ seed, season, home, homeDistrict: town.pitches[home].district }),
    notes = []
  let days = 0
  while (!run.over && days < maxDays) {
    // evening: the board, the milk, the karai
    const { day, plans } = makePlans(town, run, run.day)
    if (plans.length !== 3) notes.push('three plans')
    const plan =
      S.pick === 'any'
        ? rng.pick(plans)
        : S.pick === 'round'
          ? plans[0]
          : S.pick === 'busy'
            ? plans[1]
            : plans.reduce((a, b) => (b.est.take > a.est.take * 1.05 ? b : a))
    act.choose(run, plan)
    for (const id of S.buys)
      if (!run.own.includes(id) && run.money > UPGRADES[id].cost * 1.6 + 2500) act.own(run, id)
    const chulas = run.own.includes('chula') ? 2 : 1,
      kinds = Object.entries(plan.batch.kinds)
        .sort((a, b) => b[1] - a[1])
        .slice(0, chulas),
      total = Math.min(chulas * KARAI.perChula, Math.round(plan.batch.litres * S.litres))
    const batches = []
    for (const [kind, share] of kinds) {
      const L = Math.max(
        20,
        Math.round((total * (chulas === 1 ? 1 : share / (kinds[0][1] + (kinds[1]?.[1] || 0)))) / 5) * 5,
      )
      const got = act.milk(run, day, L, { refuseWatered: run.own.includes('lactometer') })
      if (got < 10) continue
      const r = cook(got, kind, S.skill, rng, `${seed}:${run.day}:${kind}`)
      if (r.floor < LIMITS.perfectS * 2 - 1e-6) notes.push('window under floor ' + r.floor)
      batches.push(r)
    }
    const wrap =
      S.wrap === 'dome'
        ? 1
        : [0, 1, 2, 3].reduce(
            (b, w) =>
              Math.abs(incubation(day, w) - 35) < Math.abs(incubation(day, b) - 35) &&
              (w < 3 || run.own.includes('sacks'))
                ? w
                : b,
            1,
          )
    act.cook(run, day, batches, { mix: plan.batch.mix, wrap })
    act.dawn(run, true)
    if (run.beej.line === 0 && run.beej.strength < 0.5) act.buyBeej(run)
    // the day
    act.begin(run)
    for (const kd of Object.keys(run.board)) run.board[kd] = 2 + S.price
    const order = run.plan.order
    let reserved = []
    if (order) {
      reserved = run.stock
        .filter((p) => p.kind === order.kind && p.size === order.size && p.state !== 'runny')
        .slice(0, order.n)
    }
    const route = run.plan.route.length ? run.plan.route : [null]
    let stop = 0,
      budget = 0
    while (run.hour < run.plan.hours[1] && run.hour < DAY.latest) {
      const where = route[Math.min(route.length - 1, stop)],
        pitch = where == null ? { id: 999, district: run.plan.district } : town.pitches[where],
        district = pitch.district
      if (order && !order.done && run.hour >= order.by) {
        for (const p of reserved) if (run.stock.includes(p)) act.serve(run, day, district, p, { order: true })
        act.settleOrder(run)
      }
      const rate =
        (crowdAt(day, district, run.hour, run.plan.crowd || 1) *
          pull(day, run, district, run.hour, BOARD[run.board.lal])) /
        30
      let busyS = 0
      for (const c of arrivals(run, day, pitch, run.hour, run.plan)) {
        if (c.u >= rate) continue
        let pot = pick(run, c.kind, c.size)
        if (pot && reserved.includes(pot)) pot = null
        if (!pot) {
          const alt = run.stock.find((p) => p.size === c.size && !reserved.includes(p) && p.state !== 'sour')
          if (alt && rng.chance(SUBSTITUTE)) pot = alt
        }
        if (!pot) {
          act.walked(run, district, 'none')
          continue
        }
        const why = reasons(day, run, district, run.hour, run.stock.length, run.plan, pot)
        const tasted = c.unsure && rng.chance(S.skill)
        if (!buys(c, BOARD[run.board[pot.kind]], why.total, tasted)) {
          act.walked(run, district, BOARD[run.board[pot.kind]] > 1.15 && !why.why.length ? 'gouge' : 'price')
          continue
        }
        const tie = c.tie
          ? run.helper
            ? 'perfect'
            : rng.chance(0.35 + 0.6 * S.skill)
              ? 'perfect'
              : rng.chance(0.7)
                ? 'good'
                : 'poor'
          : null
        const cost = SERVE.handS * c.n + (tie && !run.helper ? SERVE.tieS : 0)
        if (busyS + cost > DAY.hourS) {
          act.walked(run, district)
          continue
        }
        busyS += cost
        for (let q = 0; q < c.n && pot; q++) {
          act.serve(run, day, district, pot, { tie })
          pot = pick(run, c.kind, c.size)
          if (pot && reserved.includes(pot)) pot = null
        }
      }
      act.hourPasses(run, day, run.own.includes('umbrella'))
      if (++budget % 2 === 0 && stop < route.length - 1) {
        const m = town.pitches[route[stop]].links.find((l) => l[0] === route[stop + 1])?.[1] || 200,
          b = B.pack(run.stock.slice(0, 24)).bhar
        let lost = 0
        for (let s = 0; s < m / 2.8; s += 1 / 60) {
          const bump = rng.chance(1 / 60 / 9) ? rng.pick(['pothole', 'breaker', 'jostle']) : null
          const r = B.step(b, 1 / 60, {
            speed: 2.8,
            accel: rng.range(-0.5, 0.5) * (1 - S.skill),
            lean: S.skill < 0.3,
            steady: !!bump && S.skill > 0.5 && rng.chance(S.skill),
            bump,
          })
          if (r.lost) {
            lost++
            act.lose(run, run.stock.find((p) => p === r.lost) || run.stock[0])
          } else if (r.clean) act.clean(run)
        }
        act.move(run, route[++stop], m)
      }
    }
    if (order && !order.done) {
      for (const p of reserved)
        if (run.stock.includes(p)) act.serve(run, day, run.plan.district, p, { order: true })
      act.settleOrder(run)
    }
    act.close(run, day)
    days++
  }
  return { run, days, notes, row: summary(run) }
}

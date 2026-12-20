import { PNG } from 'pngjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lookups } from '../src/world/index.ts'
import { View } from '../src/render/view.ts'
import { pack, step } from '../src/jobs/bhar.ts'
import { hazards, dist } from '../src/sim/street.ts'
import { WALK, BHAR } from '../src/tuning.ts'
const town = JSON.parse(readFileSync('public/world/town.json', 'utf8'))
const gray = (name) =>
  new Uint8Array(PNG.sync.read(readFileSync('public/world/' + name + '.png')).data.filter((_, i) => !(i % 4)))
const grid = lookups({ ...town.window, road: gray('road'), kind: gray('kind') })
const { w, h, x0, z0 } = grid,
  count = w * h
const id = (p) => Math.floor(p.x - x0) + Math.floor(p.z - z0) * w
const point = (i) => ({ x: (i % w) + x0 + 0.5, z: Math.floor(i / w) + z0 + 0.5 })
// Find a walk through each part of town. Prefer a clear shoulder to cutting through narrow gaps.
const prev = new Int32Array(count).fill(-1),
  queue = [id(town.home)]
prev[queue[0]] = queue[0]
for (let i = 0; i < queue.length; i++) {
  const v = queue[i]
  for (const d of [-1, 1, -w, w, -w - 1, -w + 1, w + 1, w - 1]) {
    const j = d + v
    if (prev[j] !== -1 || Math.abs((v % w) - (j % w)) > 1) continue
    const p = point(j)
    if (!grid.open(p.x, p.z)) continue
    prev[j] = v
    queue.push(j)
  }
}
const obstacles = hazards({ ...grid, town })
globalThis.innerWidth = 1440
globalThis.innerHeight = 810
const view = { w: grid, target: {}, size: WALK.viewM }
let bad = 0
const routes = [
  'fatehali',
  'satmatha',
  'rajabazar',
  'station',
  'kalitola',
  'thanthania',
  'charmatha',
  'tinmatha',
  'college',
  'uposhohor',
]
for (const name of routes) {
  const dest = town.pitches.find((p) => p.district === name && prev[id(p)] >= 0)
  assert(dest, name + ' connected')
  const path = []
  for (let i = id(dest); i !== queue[0]; i = prev[i]) path.unshift(point(i))
  path.unshift(town.home)
  const lengths = [0]
  for (let j = 1; j < path.length; j++) lengths[j] = lengths[j - 1] + dist(path[j], path[j - 1])
  const L = lengths.at(-1),
    b = pack(Array.from({ length: 24 }, () => ({ size: 'sora', kind: 'lal', state: 'firm' }))).bhar
  let ground = 0,
    shots = 0,
    near = [],
    cx,
    cz,
    bumps = 0,
    warning = new Map()
  for (let i = 0; i < 60 * 300; i++) {
    const t = L - Math.abs((((i / 60) * 2.8) % (2 * L)) - L)
    const j = Math.max(
        1,
        lengths.findIndex((v) => v >= t),
      ),
      a = path[j - 1],
      q = path[j],
      f = (t - lengths[j - 1]) / (lengths[j] - lengths[j - 1])
    const x = a.x + (q.x - a.x) * f,
      z = a.z + (q.z - a.z) * f,
      p = { x, z }
    if (i % 30 === 0) {
      View.prototype.focus.call(view, p)
      cx ??= view.target.x
      cz ??= view.target.z
      near = obstacles.filter((o) => dist(o, p) < 18)
      for (let u = 0; u < 32; u++)
        for (let v = 0; v < 24; v++) {
          const dx = (((u + 0.5) / 32 - 0.5) * WALK.viewM * 16) / 9 / Math.SQRT2,
            dz = ((v + 0.5) / 24 - 0.5) * WALK.viewM * Math.sqrt(1.5)
          ground += +grid.open(cx + dx + dz, cz + dz - dx)
          shots++
        }
    }
    cx += ((view.target.x - cx) * WALK.camHz) / 60
    cz += ((view.target.z - cz) * WALK.camHz) / 60
    let bump = null
    for (const o of near) {
      const d = dist(o, p)
      if (d >= WALK.warningM) {
        warning.delete(o)
        continue
      }
      if (!warning.has(o)) warning.set(o, i)
      if (d < (o.type === 'breaker' ? 1.7 : WALK.bumpM) && warning.get(o) !== -1) {
        assert((i - warning.get(o)) / 60 >= 3, name + ' reaction')
        warning.set(o, -1)
        bump = o.type
        bumps++
      }
    }
    step(b, 1 / 60, { steady: true, speed: 2.8, bump })
  }
  console.log(
    name,
    'ground',
    Math.round((ground / shots) * 1000) / 10 + '%',
    'bumps',
    bumps,
    'lost',
    b.lost.length,
  )
  if (ground / shots < 0.7 || b.lost.length) bad++
}
assert.equal(bad, 0, 'failed routes')

import {
  BoxGeometry, Group, InstancedMesh, MeshStandardMaterial, Object3D, type Scene,
} from 'three'
import { t } from '../core/language'
import { sledgeTracks } from './navigation'
import { ACTS } from '../story/acts'
import { centerAt, elevation, LENGTH } from './course'
import { snowContact } from './snow-contact'
import type { SolidProp } from '../player/deflect'
import { createStormWalker } from './storm-walker'
import { cacheDistance, createRunningHusky } from './running-husky'
import { campTent, fuel, photo, pocketWatch } from './props'
import { canvasSack, emptyTin, restingHusky, slackTether, supplyCrate, wreckedSledge } from './sledge-wreck'

type CollectId = 'dog.cache' | 'pickup.photo' | 'pickup.fuel' | 'side.dog' | 'pickup.watch'
export interface LandmarkFrame {
  distance: number
  x: number // skier's lateral offset from centerAt(distance)
  dt: number // seconds of active gameplay
}
export interface Encounter {
  holding: boolean // true while stopped on an item: hold position
  prompt: string | null
  speedCap?: number // m/s ceiling while easing to a stop on an item
}

const HINT = 46 // metres ahead at which an item is announced
const APPROACH = 11 // metres over which a skier in the item's lane eases to a stop
const LANE = 2.4 // lateral half-width of an item's pickup lane
const HOLD = { item: 0.7, dog: 2.5 } // seconds stopped on an item before moving on

const triggers = ACTS.flatMap(act => act.triggers)
function at(id: string) {
  const trigger = triggers.find(t => t.id === id)
  if (!trigger) throw new Error('Missing landmark trigger ' + id)
  return trigger.at * LENGTH
}

function place(item: Object3D, lateral: number, distance: number, lift = 0) {
  const x = centerAt(distance) + lateral
  item.position.set(x, elevation(x, distance) + lift, -distance)
}

interface Stop {
  id: CollectId
  at: number
  x: number
  label: () => string
  hint: () => string
  prop: Group
  lift: number
}

function trailOffset(d: number, from: number, until: number, lane: number) {
  const bend = Math.min(1, (d - from) / 29, (until - d) / 29)
  return lane * (.5 - .5 * Math.cos(bend * Math.PI))
}

function addFootsteps(scene: Scene, from: number, until: number, lane: number) {
  const spacing = .86
  const count = Math.ceil((until - from) / spacing)
  const prints = new InstancedMesh(new BoxGeometry(1, 1, 1),
    new MeshStandardMaterial({ name: 'track', color: 0x99a5ba, roughness: 1 }), count)
  const pose = new Object3D()
  pose.scale.set(.19, .025, .38)
  for (let i = 0; i < count; i++) {
    const d = from + i * spacing
    const x = trailOffset(d, from, until, lane) + (i % 2 ? -.16 : .16)
    place(pose, x, d, .055)
    pose.rotation.x = Math.atan(elevation(pose.position.x, d + 1) - elevation(pose.position.x, d))
    pose.updateMatrix()
    prints.setMatrixAt(i, pose.matrix)
  }
  scene.add(prints)
}

/** Drive once per active frame before forward movement. Hold position while holding is true. */
export function createLandmarks(scene: Scene) {
  const ground = snowContact(scene)
  const husky = createRunningHusky(scene, ground)
  const restingDog = restingHusky()
  const restingYaw = -Math.PI * .64
  const pickupHint = () => t('Ski over to collect','滑过去就能捡起')
  const stops: Stop[] = [
    { id: 'pickup.photo', at: at('pickup.photo'), x: 8, label: () => t('Photograph','探险队合影'), hint: pickupHint, prop: photo(), lift: 0.69 },
    { id: 'side.dog', at: at('side.dog'), x: 8, label: () => t('Tethered dog','被拴住的雪橇犬'), hint: () => t('Approach to untie','滑到它身边会停下解绳'), prop: restingDog, lift: 0 },
    { id: 'pickup.fuel', at: at('pickup.fuel'), x: 8, label: () => t('Fuel','燃料'), hint: pickupHint, prop: fuel(), lift: 0.05 },
    { id: 'pickup.watch', at: at('pickup.watch'), x: -8, label: () => t('Pocket watch','怀表'), hint: pickupHint, prop: pocketWatch(), lift: 0.3 },
  ]
  const hands = stops.find(s => s.id === 'pickup.watch')!.prop.getObjectByName('watchHands')!
  const tent = campTent()
  tent.name = 'destinationCampTent'
  tent.userData.warmTentBeacon = true
  place(tent, 0, LENGTH + 3)
  scene.add(tent)
  function setTentOpen(open: boolean) {
    for (const [name, side] of [['rightFlap', 1], ['leftFlap', -1]] as const) {
      const flap = tent.getObjectByName(name)!
      flap.position.x = side * (open ? 0.84 : 0.51)
      flap.rotation.z = -side * (open ? 0.6 : 0.25)
    }
  }
  const collected = new Set<CollectId>()
  const rope = slackTether()
  place(rope, 8, at('side.dog'))
  rope.rotation.y = restingYaw
  scene.add(rope)
  const rescue = at('side.dog')
  const solids: SolidProp[] = []
  function scatter(prop: Group, lane: number, d: number, yaw: number, lift = 0, solidRadius = 0, solidHeight = 0.95) {
    place(prop, lane, d, lift)
    prop.rotation.y = yaw
    scene.add(prop)
    if (solidRadius > 0) {
      solids.push({ x: centerAt(d) + lane, d, radius: solidRadius, height: solidHeight, kind: 'crate' })
    }
  }
  scatter(wreckedSledge(), 4.7, rescue + .48, .16, 0, 1.32, 1.05)
  scatter(supplyCrate(false), 1.6, rescue + .31, .38, 0, 0.72, 0.95)
  scatter(supplyCrate(true), 5.0, rescue + 3.5, -.33, 0, 0.72, 0.95)
  scatter(canvasSack(), 2.95, rescue - 1.22, -.47)
  scatter(emptyTin(), 3.67, rescue - 1.66, .41)
  scatter(emptyTin(), 8.50, rescue - 1.14, -.59)
  scatter(supplyCrate(true), 9.45, at('pickup.photo') + 0.3, -.23, 0, 0.72, 0.95)
  const echo = createStormWalker(scene, at('echo.oates.appear'), at('echo.oates.vanish'), ground)
  const fork = at('branch.sledge'), rejoin = at('pickup.fuel') + 30
  scene.add(sledgeTracks(fork, rejoin, d => trailOffset(d, fork, rejoin, 8)))
  addFootsteps(scene, at('branch.footprints'), at('pickup.watch') + 22, -8)
  for (const stop of stops) scene.add(stop.prop)
  let active: Stop | null = null
  let holdLeft = 0
  let elapsed = 0

  function reset() {
    collected.clear()
    setTentOpen(false)
    elapsed = 0
    active = null
    holdLeft = 0
    echo.reset()
    husky.reset()
    rope.visible = true
    for (const stop of stops) {
      place(stop.prop, stop.x, stop.at, stop.lift)
      stop.prop.visible = true
      stop.prop.rotation.y = stop.id === 'side.dog' ? restingYaw : 0
    }
  }
  reset()

  function update(frame: LandmarkFrame, collect: (id: CollectId) => void): Encounter {
    const { distance, x, dt } = frame
    elapsed += dt
    hands.rotation.z = elapsed * 2.2
    echo.update(distance, dt)
    if (collected.has('side.dog')) {
      husky.update(distance, x, dt)
      if (husky.returned && !collected.has('dog.cache')) {
        collected.add('dog.cache')
        collect('dog.cache')
      }
      if (husky.carrying) return { holding: false, prompt: t('Your dog is bringing back supplies','雪橇犬正在送回补给') }
      if (distance >= cacheDistance-45 && distance < cacheDistance-4) {
        return { holding: false, prompt: t('Your dog spotted a parcel on the left','雪橇犬发现了左侧的包裹') }
      }
    }

    // Stopped on an item: a short pause (longer for the dog's rope), then collect and ski on.
    if (active) {
      holdLeft -= dt
      if (holdLeft > 0) {
        const prompt = active.id === 'side.dog' ? t('Untying · ','正在解绳 · ') + Math.ceil(holdLeft) + t(' s',' 秒') : t('Collecting ','拾起') + active.label()
        return { holding: true, prompt }
      }
      const done = active
      active = null
      collected.add(done.id)
      done.prop.visible = false
      if (done.id === 'side.dog') {
        husky.update(distance, x, dt)
        rope.visible = false
      }
      collect(done.id)
      return { holding: false, prompt: null }
    }

    const open = stops.filter(s => !collected.has(s.id) && distance <= s.at + 1)
    // Skiing straight at an item eases the skier to a stop on top of it; steering out of the lane skips it.
    const target = open.find(s => Math.abs(x - s.x) < LANE && distance >= s.at - APPROACH)
    if (target) {
      if (distance >= target.at - 0.8) {
        active = target
        holdLeft = target.id === 'side.dog' ? HOLD.dog : HOLD.item
        return { holding: true, prompt: target.id === 'side.dog' ? t('Untying the dog','正在解绳') : t('Collecting ','拾起') + target.label() }
      }
      const verb = target.id === 'side.dog' ? t('Stopping to rescue','停下解救') : t('Stopping to collect','停下拾取')
      return { holding: false, prompt: verb + ' · ' + target.label(), speedCap: Math.max(1.6, (target.at - 0.8 - distance) * 1.05) }
    }
    // Announce the next item early enough to steer for it (or away from it).
    const ahead = open.find(s => distance >= s.at - HINT && distance < s.at - 2)
    if (ahead) return { holding: false, prompt: (ahead.x > 0 ? t('Right','前方右侧') : t('Left','前方左侧')) + ' · ' + ahead.label() + ' · ' + ahead.hint() }
    return { holding: false, prompt: null }
  }

  return { reset, update, tent, walker: echo.root, solids, openTent: () => setTentOpen(true) }
}

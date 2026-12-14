import type { GunKey } from '../lib/blasterSound'

/* The one gun: the Arc Rail Pistol (modelled in 3D in lib/gun3d.ts). These are how it handles. */

export type GunSpec = {
  label: string
  w: number
  pivot: [number, number]
  muzzle: [number, number]
  eject: [number, number] | null
  /** ms between shots */
  rate: number
  pellets: number
  spread: number
  /** how far it kicks back, in px */
  kick: number
  /** how far the muzzle climbs, in degrees */
  rise: number
  /** how hard it hits what it strikes */
  power: number
  note: string
}

export const GUNS: Record<GunKey, GunSpec> = {
  arc: { label: 'Arc Rail Pistol', w: 190, pivot: [49, 38], muzzle: [188, 22], eject: [100, 12], rate: 150, pellets: 1, spread: 0, kick: 26, rise: 8, power: 1.1, note: 'Arc Rail Pistol' },
}

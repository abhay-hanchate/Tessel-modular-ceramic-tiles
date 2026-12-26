import { Color, Group, Mesh } from 'three'
import type { Placed } from '../lib/hat.ts'
import { ceramic, type Uniforms } from './materials'
import { hatGeometry, hatSdf, kiteGeometry, kiteSdf } from './geometry'

/** The tile that leaves the floor: one solid hat that can come apart into its eight kites. */
export class HeroTile {
  readonly group = new Group()
  private solid: Mesh
  private kites: { mesh: Mesh; x: number; z: number }[] = []
  readonly uniforms: Uniforms = {
    uColor: { value: new Color('#86b69d') }, uRough: { value: 0.12 }, uSeed: { value: 0.37 },
    uFire: { value: 1 }, uHeat: { value: 0 },
  }

  constructor(readonly home: Placed) {
    this.solid = new Mesh(
      hatGeometry(false, 5),
      ceramic({ vertex: 'solo', uniforms: this.uniforms, sdf: hatSdf(), frame: [1, 0, 0, -1], firing: true }),
    )
    this.group.add(this.solid)
    const sdf = kiteSdf()
    for (let i = 0; i < 8; i++) {
      const { geo, x, z, frame } = kiteGeometry(i)
      const uniforms = { ...this.uniforms, uSeed: { value: 0.37 + i * 0.013 } }
      const mesh = new Mesh(geo, ceramic({ vertex: 'solo', uniforms, sdf, frame, firing: true }))
      this.kites.push({ mesh, x, z })
      this.group.add(mesh)
    }
    this.group.traverse((o) => { o.castShadow = o.receiveShadow = true })
    this.explode(0, 0)
  }

  explode(amount: number, time: number) {
    const open = amount > 0.002
    this.solid.visible = !open
    this.kites.forEach(({ mesh, x, z }, i) => {
      mesh.visible = open
      const k = 1 + amount * 0.68
      const drift = Math.sin(time * 0.8 + i * 1.7) * 0.06 * amount
      mesh.position.set(x * k, drift + Math.sin(i * 2.4) * 0.22 * amount, z * k)
      mesh.rotation.set(Math.sin(i * 1.9) * 0.22 * amount, Math.sin(i * 3.1) * 0.18 * amount, Math.cos(i * 2.3) * 0.22 * amount)
    })
  }
}

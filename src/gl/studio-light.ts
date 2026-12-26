import {
  BackSide, BoxGeometry, Color, Mesh, MeshBasicMaterial, PMREMGenerator, PlaneGeometry, Scene, SphereGeometry,
  type WebGLRenderer,
} from 'three'

/**
 * A photo studio made of light panels. Glaze is mostly reflection, so what the
 * tiles mirror matters more than what lights them: tall gridded windows on one
 * side, a long overhead strip, and a dim room everywhere else.
 */
export function studioEnvironment(renderer: WebGLRenderer) {
  const scene = new Scene()
  const add = (w: number, h: number, power: number, tint: string, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power), side: 2 }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    scene.add(m)
  }
  scene.add(new Mesh(new SphereGeometry(30, 32, 16), new MeshBasicMaterial({ color: new Color('#5d6b69'), side: BackSide })))
  const floor = new Mesh(new BoxGeometry(60, 0.1, 60), new MeshBasicMaterial({ color: new Color('#2c2f30') }))
  floor.position.y = -6
  scene.add(floor)

  // Window wall: three bays of two panes.
  for (let i = -1; i <= 1; i++)
    for (let j = 0; j < 2; j++) add(4.6, 5.2, 4.6, '#eefaf4', i * 5.2, 4 + j * 5.8, -17)
  // Gridded skylight, off-centre so a top-down camera catches it in some tiles and not others.
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) add(2.3, 2.9, 6.5, '#fbfdff', -8.5 + i * 2.8, 15, -4 + j * 3.4)
  add(1.2, 14, 4.5, '#fff6ea', 9, 12, 4)
  // Warm bounce from behind the camera and a cool side fill.
  add(12, 5, 1.5, '#ffd9b8', 4, 4, 18)
  add(5, 10, 2.2, '#cfe4ff', -18, 5, 3)

  const pmrem = new PMREMGenerator(renderer)
  const env = pmrem.fromScene(scene, 0.015).texture
  pmrem.dispose()
  return env
}

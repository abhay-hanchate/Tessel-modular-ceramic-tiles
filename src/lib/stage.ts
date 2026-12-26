import type { World } from '@/gl/world'

/** The one 3D world, reachable by the page chapters that steer it. */
export const stage: { world: World | null } = { world: null }
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

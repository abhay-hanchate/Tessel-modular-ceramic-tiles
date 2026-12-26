import { Suspense, lazy, useEffect, useState } from 'react'
import { Nav } from '@/components/Nav'
import { startScroll } from '@/lib/motion'
import { Builder } from '@/sections/Builder'
import { End } from '@/sections/End'
import { Glazes } from '@/sections/Glazes'
import { Hero } from '@/sections/Hero'
import { Kiln } from '@/sections/Kiln'
import { Module } from '@/sections/Module'
import { Order } from '@/sections/Order'
import { Pattern } from '@/sections/Pattern'
import { Rooms } from '@/sections/Rooms'
import { Vault } from '@/sections/Vault'

// The words arrive first; the 3D follows in its own file.
const Scene = lazy(() => import('@/components/Scene').then((m) => ({ default: m.Scene })))

export default function App() {
  const [ready, setReady] = useState(false)
  const [dark, setDark] = useState(false)
  useEffect(startScroll, [])

  return (
    <>
      <Suspense>
        <Scene onDark={setDark} onReady={() => setReady(true)} />
      </Suspense>
      <Nav dark={dark} />
      <main className="relative">
        <Hero ready={ready} />
        <Pattern />
        <Module />
        <Kiln dark={dark} />
        <Glazes />
        <Vault />
        <Rooms />
        <Builder />
        <Order />
        <End ready={ready} />
      </main>
    </>
  )
}

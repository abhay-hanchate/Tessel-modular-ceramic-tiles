import { useEffect, useState } from 'react'
import { Nav } from '@/components/Nav'
import { Scene } from '@/components/Scene'
import { startScroll } from '@/lib/motion'

export default function App() {
  const [, setReady] = useState(false)
  const [dark, setDark] = useState(false)
  useEffect(startScroll, [])

  return (
    <>
      <Scene onDark={setDark} onReady={() => setReady(true)} />
      <Nav dark={dark} />
      <main className="relative">
      </main>
    </>
  )
}

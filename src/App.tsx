import { useEffect, useState } from 'react'
import { Scene } from '@/components/Scene'
import { startScroll } from '@/lib/motion'

export default function App() {
  const [, setReady] = useState(false)
  const [, setDark] = useState(false)
  useEffect(startScroll, [])

  return (
    <>
      <Scene onDark={setDark} onReady={() => setReady(true)} />
      <main className="relative">
      </main>
    </>
  )
}

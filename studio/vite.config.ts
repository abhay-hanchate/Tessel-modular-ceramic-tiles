import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const out = fileURLToPath(new URL('./out/', import.meta.url))

/** Serves the photo studio and saves finished frames into studio/out. */
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  server: { port: 5179, strictPort: true, fs: { allow: ['..'] } },
  plugins: [
    {
      name: 'save-frame',
      configureServer(server) {
        server.middlewares.use('/save', (req, res) => {
          const name = new URL(req.url ?? '', 'http://x').searchParams.get('name')?.replace(/[^\w-]/g, '') || 'frame'
          const parts: Buffer[] = []
          req.on('data', (d) => parts.push(d))
          req.on('end', () => {
            mkdirSync(out, { recursive: true })
            const body = Buffer.concat(parts)
            writeFileSync(out + name + (body[0] === 0x89 ? '.png' : '.txt'), body)
            res.end('ok')
          })
        })
      },
    },
  ],
})

import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { answer } from './api/chat.ts'

const root = dirname(fileURLToPath(import.meta.url))

// Serves POST /api/chat from the dev and preview servers, so the AI keys stay on this machine (in app/.env)
// and never reach the browser. The .env file is re-read on every request: add a key, no restart needed.
function chatApi(mode: string): Plugin {
  const handle: Connect.NextHandleFunction = async (req, res, next) => {
    if (req.url !== '/api/chat') return next()
    const send = (code: number, body: unknown) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)) }
    if (req.method !== 'POST') return send(405, { error: 'Use POST' })
    let raw = ''
    for await (const chunk of req) raw += chunk
    try {
      const { messages } = JSON.parse(raw || '{}')
      send(200, await answer(messages, loadEnv(mode, root, '')))
    } catch (e) {
      send((e as { status?: number }).status ?? 500, { error: e instanceof Error ? e.message : String(e) })
    }
  }
  return { name: 'amber-chat-api', configureServer: (s) => { s.middlewares.use(handle) }, configurePreviewServer: (s) => { s.middlewares.use(handle) } }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), chatApi(mode)],
}))

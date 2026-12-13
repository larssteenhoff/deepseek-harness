import { readdirSync, statSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'

export const name = 'row-status'
export const inject = ['webServer']

// A turn left open in the session log reads as running while the owner keeps
// writing records; a stale log means the owner died mid-turn, not a live one.
const FRESH_MS = 10 * 60 * 1000
const POLL_MS = 2000

function decode(file) {
  return new Promise((resolve) => {
    const chunks = []
    const child = spawn('zstd', ['-dc', file], { stdio: ['ignore', 'pipe', 'ignore'] })
    child.stdout.on('data', (chunk) => chunks.push(chunk))
    child.stdout.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    child.stdout.on('error', () => resolve(''))
    child.on('error', () => resolve(''))
    child.on('close', (code) => { if (code !== 0) resolve(Buffer.concat(chunks).toString('utf8')) })
  })
}

function derive(text, mtimeMs) {
  let openTurn = false
  let lastStart = -1
  let lastEnd = -1
  const asked = new Set()
  const decided = new Set()
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let record
    try { record = JSON.parse(line) } catch { continue }
    if (record.type === 'turn/start') { lastStart = record.seq; openTurn = true }
    else if (record.type === 'turn/end') { lastEnd = record.seq; openTurn = false }
    else if (record.type === 'approval/asked') { asked.add(record.data.id); decided.delete(record.data.id) }
    else if (record.type === 'approval/decided') { decided.add(record.data.id) }
  }
  const running = openTurn && lastStart > lastEnd && Date.now() - mtimeMs < FRESH_MS
  const pending = [...asked].some((id) => !decided.has(id)) ? 'approval' : null
  return { running, pending }
}

export function apply(ctx) {
  const root = join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'sessions')
  const seen = new Map()
  const status = new Map()
  const emitted = new Map()

  async function scan() {
    let projects
    try { projects = readdirSync(root) } catch { return }
    const found = new Map()
    for (const project of projects) {
      let sessions
      try { sessions = readdirSync(join(root, project)) } catch { continue }
      for (const session of sessions) {
        const file = join(root, project, session, 'session.v4.jsonl.zstd')
        let st
        try { st = statSync(file) } catch { continue }
        const stamp = st.mtimeMs + ':' + st.size
        found.set(session, { file, stamp })
        const previous = seen.get(session)
        if (previous && previous.stamp === stamp) continue
        seen.set(session, { stamp })
        const text = await decode(file)
        const derived = derive(text, st.mtimeMs)
        status.set(session, derived)
        const previousRunning = emitted.get(session)
        if (previousRunning !== derived.running) {
          emitted.set(session, derived.running)
          console.log(`row-status emit ${session} ${derived.running}`)
          ctx.emit('api-session/status', session, derived.running)
        }
      }
    }
    for (const session of seen.keys()) if (!found.has(session)) { seen.delete(session); status.delete(session) }
  }

  ctx.effect(() => {
    scan()
    const timer = setInterval(scan, POLL_MS)
    return () => clearInterval(timer)
  }, 'row-status: session log status poll')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: '/local-row-status',
    handler: async (req, res) => {
      const body = {}
      for (const [id, entry] of status) body[id] = entry
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify(body))
    },
  }), 'row-status: status route')
}

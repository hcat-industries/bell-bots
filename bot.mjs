import { createServer } from 'node:http'

/**
 * Example Bell custom bot.
 *
 * Env:
 *   BELL_RELAY_URL  Relay base URL (default https://bell-09u1ec.freebuff.site)
 *   BELL_BOT_TOKEN  Bot token from Admin -> Custom bots (shown once on create)
 *   PORT            Local port (default 8788)
 *
 * 1. Create a bot in Bell Admin -> Custom bots with a webhook URL that points here
 *    (use a public tunnel URL in front of this server).
 * 2. Run: BELL_BOT_TOKEN=... npm start
 * 3. A user opens a chat with the bot and sends a message.
 * 4. The Relay posts { event: "bot.message", bot, from, text, at } to /webhook.
 * 5. This bot sends a reply with POST /v1/bot/reply.
 */

const RELAY = (process.env.BELL_RELAY_URL || 'https://bell-09u1ec.freebuff.site').replace(/\/+$/, '')
const BOT_TOKEN = process.env.BELL_BOT_TOKEN || ''
const PORT = Number(process.env.PORT || 8788)

function replyFor(text) {
  const clean = (text || '').trim()
  const lower = clean.toLowerCase()
  if (lower === 'ping') return 'pong'
  if (lower === 'help' || lower === '!help') return 'Commands: ping, help, echo <text>.'
  if (lower.startsWith('echo ')) return clean.slice(5)
  return 'Got your message: ' + clean
}

async function sendReply(to, text) {
  const res = await fetch(RELAY + '/v1/bot/reply', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-bot-token': BOT_TOKEN },
    body: JSON.stringify({ to, text }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    console.error('Reply failed:', res.status, data.error || '')
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > 1_000_000) {
        reject(new Error('Body is too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch (error) {
        reject(error)
      }
    })
    req.on('error', reject)
  })
}

const server = createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/plain' })
    res.end('Bell bot is running. POST /webhook for events.\n')
    return
  }
  if (req.method !== 'POST' || !(req.url || '').startsWith('/webhook')) {
    res.writeHead(404, { 'content-type': 'text/plain' })
    res.end('Not found')
    return
  }
  try {
    const event = await readBody(req)
    console.log('Event:', JSON.stringify(event))
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ ok: true }))
    if (event?.event === 'bot.message' && typeof event.from === 'string' && typeof event.text === 'string') {
      if (BOT_TOKEN) await sendReply(event.from, replyFor(event.text))
      else console.log('No BELL_BOT_TOKEN set. Copy it from the admin panel when you create the bot.')
    }
  } catch (error) {
    res.writeHead(400, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Bad request' }))
  }
})

server.listen(PORT, '127.0.0.1', () => {
  console.log('Bell bot webhook listening on http://127.0.0.1:' + PORT + '/webhook')
})

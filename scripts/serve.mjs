import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const port = Number(process.env.PORT || 4173)
const media = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.ttf': 'font/ttf' }

createServer(async (req, res) => {
  try {
    let path = new URL(req.url, 'http://localhost').pathname
    if (path === '/') path = '/index.html'
    if (!/^\/(index\.html|main\.js|audio\.js|src\/[\w-]+\.js|assets\/[\w.-]+\.(ttf|webp)|dist\/Clawback\.html)$/.test(path)) throw Error('Not found')
    const body = await readFile(join(root, path))
    res.writeHead(200, { 'Content-Type': media[extname(path)], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' })
    res.end(body)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    res.end('Not found')
  }
}).listen(port, '127.0.0.1', () => console.log('Clawback is ready at http://127.0.0.1:' + port))

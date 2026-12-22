import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const DIST_DIR = path.join(ROOT_DIR, 'dist')
const HOST = '127.0.0.1'
const PORT = Number(process.env.ATLAS_PORT || 4173)

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase()
  const mime = MIME_TYPES[ext] || 'application/octet-stream'
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Internal server error')
      return
    }
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': ext === '.html' || filePath.endsWith('sw.js') ? 'no-cache' : 'public, max-age=31536000',
    })
    res.end(content)
  })
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0]
  const safeRelative = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '')
  let targetPath = path.join(DIST_DIR, safeRelative === '/' || safeRelative === '\\' ? 'index.html' : safeRelative)

  if (!targetPath.startsWith(DIST_DIR)) {
    res.writeHead(403)
    res.end('Forbidden')
    return
  }

  fs.stat(targetPath, (err, stat) => {
    if (!err && stat.isFile()) {
      sendFile(res, targetPath)
      return
    }
    // SPA fallback to index.html
    const indexPath = path.join(DIST_DIR, 'index.html')
    if (fs.existsSync(indexPath)) {
      sendFile(res, indexPath)
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('ATLAS dist/index.html not found. Run npm run build first.')
    }
  })
})

server.listen(PORT, HOST, () => {
  console.log(`ATLAS running at http://${HOST}:${PORT}`)
})

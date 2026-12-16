import { build } from 'esbuild'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, 'dist')
const assets = join(root, 'assets')

export async function bundle() {
  const files = (await readdir(assets)).sort()
  const types = { ttf: 'font/ttf', webp: 'image/webp', woff2: 'font/woff2' }
  const bundle = await build({
    absWorkingDir: root,
    entryPoints: ['main.js'],
    format: 'iife',
    target: ['es2022'],
    bundle: true,
    minify: true,
    write: false,
  })

  let script = bundle.outputFiles[0].text
  let page = await readFile(join(root, 'index.html'), 'utf8')
  let notices = ''
  for (const name of files) {
    const mime = types[name.split('.').pop()]
    const data = await readFile(join(assets, name))
    if (name.endsWith('license.txt')) notices += '\n' + name + '\n' + data.toString('utf8')
    if (!mime) continue
    const path = 'assets/' + name
    if (!(script.includes(path) || page.includes(path))) throw Error('Asset is not statically referenced: ' + path)
    const uri = 'data:' + mime + ';base64,' + data.toString('base64')
    script = script.replaceAll('./' + path, uri).replaceAll(path, uri)
    page = page.replaceAll('./' + path, uri).replaceAll(path, uri)
  }

  const entry = /<script\s+type="module"\s+src="\.\/main\.js"><\/script>/
  if (!entry.test(page)) throw Error('Could not locate main.js in the HTML template.')
  page = page.replace(entry, () =>
    '<script type="text/plain" id="font-licenses">' + notices.replaceAll('<', '&lt;') + '</script>\n' +
    '<script>' + script.replaceAll('</script', '<\\/script') + '</script>')
  if (page.includes('assets/') || /<script[^>]+\bsrc=/.test(page)) throw Error('Unresolved offline dependency.')
  return page
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const page = await bundle()
  await mkdir(output, { recursive: true })
  await writeFile(join(output, 'Clawback.html'), page)
  console.log('Built dist/Clawback.html (' + (Buffer.byteLength(page) / 1048576).toFixed(2) + ' MiB)')
}

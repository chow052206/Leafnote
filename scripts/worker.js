// The portable app runs without Sites. Build a self-contained Worker when configured.
import { build } from 'esbuild'
import { existsSync } from 'node:fs'
import { cp, readdir, readFile, mkdir } from 'node:fs/promises'
import { extname } from 'node:path'

if (existsSync('.openai/hosting.json')) {
  await mkdir('dist/.openai', { recursive: true })
  await cp('.openai/hosting.json', 'dist/.openai/hosting.json')
  await cp('drizzle', 'dist/.openai/drizzle', { recursive: true })
  const types = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml',
    '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.woff': 'font/woff' }
  const assets = {}
  for (const item of await readdir('dist/client', { recursive: true, withFileTypes: true })) {
    if (!item.isFile()) continue
    const path = (item.parentPath + '/' + item.name).replaceAll('\\', '/')
    const key = path.slice(path.indexOf('/client/') + 7)
    assets[key] = { type: types[extname(item.name)], data: await readFile(path, 'base64') }
  }
  await build({
    entryPoints: ['server/worker.js'], bundle: true, format: 'esm', outfile: 'dist/server/index.js',
    plugins: [{
      name: 'embed-client',
      setup(build) {
        build.onResolve({ filter: /^virtual:assets$/ }, () => ({ path: 'assets', namespace: 'inline' }))
        build.onLoad({ filter: /.*/, namespace: 'inline' }, () => ({
          contents: JSON.stringify(assets), loader: 'json',
        }))
      },
    }],
  })
}

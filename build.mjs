import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'

const html = readFileSync('index.html', 'utf8')
const css = readFileSync('styles.css', 'utf8')
const files = new Set(['index.html', 'robots.txt', 'sitemap.xml', 'Manrope-LICENSE.txt'])
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1])
assert.equal(ids.length, new Set(ids).size, 'Duplicate HTML id')
const projects = [...html.matchAll(/<article\s+data-key="([^"]+)"/g)].map(match => match[1])
assert.equal(projects.length, new Set(projects).size, 'Duplicate project URL')

const urls = [
  ...html.matchAll(/(?:href|src)="([^"]+)"/g),
  ...css.matchAll(/url\(([^)]+)\)/g)
]
for (const [,url] of urls) {
  if (url.startsWith('#project/')) assert(projects.includes(url.slice(9)), 'Missing project ' + url)
  else if (url.startsWith('#')) assert(ids.includes(url.slice(1)), 'Missing target ' + url)
  else if (!/^(https:|mailto:|tel:)/.test(url)) files.add(decodeURIComponent(url.split('?')[0]))
}
mkdirSync('dist', {recursive:true})
for (const file of files) {
  assert(!/[\\/]/.test(file) && statSync(file).size > 0, 'Invalid asset ' + file)
  copyFileSync(file, 'dist/' + file)
}
console.log('Checked local references and built ' + files.size + ' files in dist/')

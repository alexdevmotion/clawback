import test from 'node:test'
import assert from 'node:assert/strict'
import { Script } from 'node:vm'
import { bundle } from '../scripts/build.mjs'

test('the offline game embeds every chapter, cover, font and license and needs no server', async () => {
  const page = await bundle()
  assert.equal(page.match(/data:image\/webp;base64,/g)?.length, 5)
  assert.equal(page.match(/data:font\/ttf;base64,/g)?.length, 4)
  assert.ok(page.includes('data:image/svg+xml,'))
  assert.match(page, /SIL OPEN FONT LICENSE/i)
  for (const font of ['barlow','barlowcondensed','lilitaone','luckiestguy']) {
    assert.ok(page.includes(font + '-license.txt'))
  }
  assert.doesNotMatch(page, /assets\/|<script[^>]+src=|<link[^>]+href=["']http|type="module"/i)
  const code = page.match(/<script>([\s\S]+?)<\/script>/)?.[1]
  assert.ok(code)
  assert.doesNotThrow(() => new Script(code))
})

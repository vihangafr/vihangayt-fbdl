const assert = require('assert')
const { fbdl1, fbdl2, FbdlError } = require('./app.js')

;(async () => {
  const url = 'https://www.facebook.com/watch/?v=10153231379946729'

  await assert.rejects(() => fbdl2('nope'), FbdlError)
  assert.strictEqual((await fbdl1('nope')).status, false)

  const res = await fbdl2(url)
  assert.strictEqual(res.status, true)
  assert(/^https:\/\//.test(res.result.HD), 'HD link expected')
  console.log('all fbdl tests passed (the downloader service rate limits repeated calls)')
})().catch((err) => {
  console.error(err)
  process.exit(1)
})

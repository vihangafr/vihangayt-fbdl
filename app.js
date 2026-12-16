'use strict'

const BASE = 'https://getfvid.com'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'
const AUTHOR = '@VihangaYT'
const PENDING = new Set(['active', 'processing', 'pending', 'queued', 'waiting'])

class FbdlError extends Error {
  constructor(message, cause) {
    super(message)
    this.name = 'FbdlError'
    if (cause) this.cause = cause
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function checkUrl(url) {
  if (typeof url !== 'string' || !/^https?:\/\/([\w-]+\.)*(facebook\.com|fb\.watch|fb\.com)\//i.test(url.trim())) {
    throw new FbdlError('A facebook video url is required')
  }
  return url.trim()
}

async function submit(url) {
  const home = await fetch(BASE + '/', { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) })
  const cookie = home.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
  const token = /name="_token" value="([^"]+)"/.exec(await home.text())
  if (!token) throw new FbdlError('Downloader service changed its page')
  const res = await fetch(BASE + '/downloader', {
    method: 'POST',
    headers: {
      'user-agent': UA,
      cookie,
      referer: BASE + '/',
      'content-type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({ url, _token: token[1] }),
    signal: AbortSignal.timeout(30000)
  })
  const job = /data-status-url="([^"]+)"/.exec(await res.text())
  return job ? { job: job[1], cookie } : null
}

async function poll({ job, cookie }) {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(job, {
      headers: { 'user-agent': UA, cookie, accept: 'application/json' },
      signal: AbortSignal.timeout(30000)
    })
    const json = await res.json().catch(() => null)
    if (json && !PENDING.has(json.status)) return json
    await sleep(2000)
  }
  throw new FbdlError('Timed out waiting for the video')
}

async function resolveVideo(url) {
  url = checkUrl(url)
  let started = null
  for (let attempt = 0; attempt < 3 && !started; attempt++) {
    try {
      started = await submit(url)
    } catch (err) {
      if (err instanceof FbdlError) throw err
      if (attempt === 2) throw new FbdlError('Request failed: ' + err.message, err)
    }
    if (!started) await sleep(1500)
  }
  if (!started) throw new FbdlError('The downloader service did not accept the url, try again later')
  const json = await poll(started)
  const result = json.result
  if (json.status !== 'completed' || !result || !result.success) {
    throw new FbdlError((result && (result.message || result.code)) || 'Video not found or not public')
  }
  const videos = (result.videos || []).filter((v) => v && v.url)
  if (!videos.length) throw new FbdlError('No download link found')
  return { title: (result.metadata && result.metadata.title) || '', videos }
}

/**
 * Resolve a public Facebook video.
 * `result.HD`, `result.SD` and `result.Audio` are links when available (`videos` lists every link).
 */
async function fbdl2(url) {
  const { title, videos } = await resolveVideo(url)
  const isAudio = (v) => /audio|mp3|m4a/i.test(`${v.quality} ${v.format}`)
  const video = videos.filter((v) => !isAudio(v))
  const height = (v) => parseInt(v.quality, 10) || 0
  video.sort((a, b) => height(b) - height(a))
  const audio = videos.find(isAudio)
  return {
    status: true,
    author: AUTHOR,
    result: {
      Title: title,
      HD: video[0] && video[0].url,
      SD: video.length > 1 ? video[video.length - 1].url : undefined,
      Audio: audio && audio.url,
      videos
    }
  }
}

/** Same lookup as `fbdl2`, returning the raw list: `{ status, title, videos }`. */
async function fbdl1(url) {
  try {
    const { title, videos } = await resolveVideo(url)
    return { status: true, title, videos }
  } catch (err) {
    return { status: false, message: err.message }
  }
}

module.exports = { fbdl1, fbdl2, FbdlError }

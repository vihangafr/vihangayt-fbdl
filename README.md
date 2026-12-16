# vihangayt-fbdl

Get download links for public Facebook videos from Node.js. No API key and no dependencies.

## Install

```sh
npm i vihangayt-fbdl
```

Requires Node.js 18 or newer.

## Usage

```js
const { fbdl1, fbdl2 } = require('vihangayt-fbdl')

async function main() {
  const res = await fbdl2('https://www.facebook.com/watch/?v=10153231379946729')
  console.log(res)
}

main()
```

### `fbdl2(url)`

Resolves to:

```js
{
  status: true,
  author: '@VihangaYT',
  result: {
    Title: 'How to share with just friends.',
    HD: 'https://video...fbcdn.net/....mp4',   // best quality
    SD: 'https://video...fbcdn.net/....mp4',   // lowest quality, when more than one exists
    Audio: undefined,                            // only when the service returns an audio link
    videos: [ { url, quality, format, verified } ] // every link the service returned
  }
}
```

Rejects with a `FbdlError` for an invalid url, a private or missing video, or a failed request.

### `fbdl1(url)`

Same lookup, but never rejects: resolves to `{ status: true, title, videos }` or `{ status: false, message }`.

## Notes

- Only public videos work.
- Links come from the free [getfvid.com](https://getfvid.com) service and expire after a while, so download soon after you get them.
- The service limits repeated requests from one network. If a call fails with "did not accept the url", wait a minute and retry.

## Contact and donations

- WhatsApp: [+94 76 289 8541](https://wa.me/94762898541) (donations or anything else)
- Website: [vihangayt.com](https://vihangayt.com)
- Email: [contact.vihangax@gmail.com](mailto:contact.vihangax@gmail.com)

## License

ISC

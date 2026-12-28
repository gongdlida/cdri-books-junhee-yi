import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createSecureServer } from 'node:http2'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

import type { Browser } from 'puppeteer-core'

import { BOOK_COUNT } from './kakao-books.mts'

const PORT = 3191

/** 크기와 응답 시간을 실제로 잰 값에 맞췄다. grain은 그림의 거친 정도로, 파일이 13KB와 55KB쯤 되게 한다. (#109) */
const THUMBNAIL = { width: 120, height: 174, grain: 200, responseMs: 11 }
const ORIGINAL = { width: 458, height: 678, grain: 21, responseMs: 67 }

/** 브라우저가 표지의 원래 주소로 요청해도 이 컴퓨터의 서버로 오게 한다. */
export const COVER_BROWSER_ARGS = [
  `--host-resolver-rules=MAP search1.kakaocdn.net:443 127.0.0.1:${PORT}, MAP t1.daumcdn.net:443 127.0.0.1:${PORT}`,
  '--ignore-certificate-errors',
]

/** 실제 표지처럼 HTTPS로 주려고 재는 동안만 쓸 인증서를 만든다. */
const createCertificate = () => {
  const folder = mkdtempSync(join(tmpdir(), 'lighthouse-cover-'))
  const key = join(folder, 'key.pem')
  const cert = join(folder, 'cert.pem')
  try {
    execFileSync(
      'openssl',
      ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1'].concat([
        '-subj',
        '/CN=localhost',
        '-keyout',
        key,
        '-out',
        cert,
      ]),
      { stdio: 'ignore' },
    )
    return { key: readFileSync(key), cert: readFileSync(cert) }
  } finally {
    rmSync(folder, { recursive: true })
  }
}

/** 실제 표지를 저장소에 두지 않으려고 책마다 다른 그림을 브라우저로 그린다. 다시 그려도 같다. */
const drawCovers = async (browser: Browser, size: typeof THUMBNAIL) => {
  const page = await browser.newPage()
  const covers = await page.evaluate(
    ({ width, height, grain }, count) =>
      Array.from({ length: count }, (_, index) => {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        if (!context) throw new Error('표지를 그리지 못했습니다.')

        context.fillStyle = `hsl(${index * 47} 45% 60%)`
        context.fillRect(0, 0, width, height)
        context.fillStyle = `hsl(${index * 47 + 180} 50% 30%)`
        context.fillRect(width * 0.15, height * 0.2, width * 0.7, height * 0.12)

        const image = context.getImageData(0, 0, width, height)
        let seed = index + 1
        for (let offset = 0; offset < image.data.length; offset += 4) {
          seed = (seed * 48271) % 2147483647
          const noise = (seed / 2147483647 - 0.5) * grain
          for (const channel of [0, 1, 2]) {
            image.data[offset + channel] = (image.data[offset + channel] ?? 0) + noise
          }
        }
        context.putImageData(image, 0, 0)
        return canvas.toDataURL('image/jpeg', 0.85).replace(/^.*,/, '')
      }),
    size,
    BOOK_COUNT,
  )
  await page.close()
  return covers.map((cover) => Buffer.from(cover, 'base64'))
}

export const startCoverServer = async (browser: Browser) => {
  const thumbnails = await drawCovers(browser, THUMBNAIL)
  const originals = await drawCovers(browser, ORIGINAL)

  const server = createSecureServer(
    { ...createCertificate(), allowHTTP1: true },
    async (request, response) => {
      const url = new URL(request.url, 'https://localhost')
      const source = url.searchParams.get('fname')
      const index = Number(new URL(source ?? url).pathname.split('/').at(-1))
      const cover = (source ? thumbnails : originals)[index]

      await wait((source ? THUMBNAIL : ORIGINAL).responseMs)
      if (!cover) {
        response.writeHead(404).end()
        return
      }
      response.writeHead(200, {
        'content-type': 'image/jpeg',
        'content-length': cover.length,
        'cache-control': 'max-age=21600',
      })
      response.end(cover)
    },
  )
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject).listen(PORT, '127.0.0.1', resolve)
  })
  return server
}

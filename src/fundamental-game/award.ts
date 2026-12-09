import { loc, type LText } from '../i18n/locale'
import { checksum, courseScore, type Certificate, type Progress } from './model'

export function createCertificate(name: string, progress: Progress): Certificate {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  const id = `ICM-${Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('').toUpperCase()}`
  const score = courseScore(progress)
  return {
    name,
    id,
    check: checksum(name, id, score),
    issuedAt: new Date().toISOString(),
    score,
  }
}

export function downloadText(filename: string, text: string) {
  downloadFile(filename, new Blob([text], { type: 'text/plain;charset=utf-8' }))
}

export function downloadFile(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", system-ui, sans-serif'
const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace'

export function downloadCertificate(
  certificate: Certificate,
  isPractice: boolean,
  maxScore: number,
  chinese: boolean,
) {
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 1000
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('Canvas unavailable'))

  const say = (text: LText) => (chinese ? text.zh : (text.en ?? text.zh))
  const center = (text: string, size: number, y: number, color: string, weight = '400') => {
    ctx.fillStyle = color
    ctx.font = `${weight} ${size}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText(text, 800, y, 1280)
  }

  // 背景与网格
  ctx.fillStyle = '#0a111c'
  ctx.fillRect(0, 0, 1600, 1000)
  ctx.strokeStyle = 'rgba(88, 166, 255, 0.07)'
  ctx.lineWidth = 1
  for (let x = 0; x <= 1600; x += 40) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 1000)
    ctx.stroke()
  }
  for (let y = 0; y <= 1000; y += 40) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(1600, y)
    ctx.stroke()
  }

  const gradient = ctx.createLinearGradient(80, 0, 1520, 0)
  gradient.addColorStop(0, '#58a6ff')
  gradient.addColorStop(0.55, '#79c0ff')
  gradient.addColorStop(1, '#3fb950')
  ctx.fillStyle = gradient
  ctx.fillRect(80, 52, 1440, 6)

  // 边框
  ctx.strokeStyle = '#24405c'
  ctx.lineWidth = 2
  ctx.strokeRect(44, 44, 1512, 912)
  ctx.strokeStyle = '#1a2c42'
  ctx.lineWidth = 1
  ctx.strokeRect(64, 64, 1472, 872)

  // 页眉
  ctx.textAlign = 'left'
  ctx.fillStyle = '#58a6ff'
  ctx.font = `700 26px ${FONT}`
  ctx.fillText('IC MONK', 110, 128)
  ctx.fillStyle = '#8b98a8'
  ctx.font = `500 15px ${MONO}`
  ctx.fillText('ATE LAB / IC FUNDAMENTAL', 110, 156)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#8b98a8'
  ctx.font = `400 14px ${MONO}`
  ctx.fillText('SN74LS163A · REV 2', 1490, 128)
  ctx.fillStyle = '#5f6873'
  ctx.fillText(certificate.id, 1490, 156)

  // 标题
  center(say(loc('结业证书', 'CERTIFICATE OF COMPLETION')), chinese ? 66 : 52, 268, '#e6edf3', '700')
  center('CERTIFICATE OF COMPLETION', 16, 304, '#5f6873', '400')

  // 姓名
  center(certificate.name, certificate.name.length > 14 ? 62 : 84, 442, '#ffffff', '700')
  ctx.strokeStyle = '#2f4a66'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(420, 478)
  ctx.lineTo(1180, 478)
  ctx.stroke()

  // 正文
  center(
    say(loc('完成《LS163A 测试程序实战》全部八关 · 十六张工单', 'Completed the LS163A test-program lab: eight stages and sixteen work orders')),
    28,
    532,
    '#b6c9d4',
  )
  center(`SCORE ${certificate.score} / ${maxScore}`, 30, 596, '#3fb950', '700')

  // 页脚
  ctx.textAlign = 'left'
  ctx.fillStyle = '#8b98a8'
  ctx.font = `400 15px ${MONO}`
  ctx.fillText(`ISSUED ${certificate.issuedAt.slice(0, 10)}`, 110, 700)
  ctx.fillText(`VERIFY ${certificate.check}`, 110, 728)
  ctx.fillText('FUNCTION · DC · AC · BIN', 110, 756)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#5f6873'
  ctx.font = `400 13px ${FONT}`
  ctx.fillText(say(loc('学习纪念 · 非可核验证书', 'Learning keepsake · not independently verifiable')), 1490, 700)
  ctx.fillText(say(loc('进度与姓名仅保存在当前浏览器', 'Progress and name stored only in this browser')), 1490, 726)

  // 波形装饰
  ctx.strokeStyle = 'rgba(88, 166, 255, 0.22)'
  ctx.lineWidth = 2
  ctx.beginPath()
  const base = 852
  ctx.moveTo(240, base)
  for (let index = 0; index < 10; index += 1) {
    const x = 240 + index * 112
    const high = index % 3 === 1 ? base - 46 : base
    ctx.lineTo(x + 56, high)
    ctx.lineTo(x + 56, high)
    ctx.lineTo(x + 112, high)
    ctx.lineTo(x + 112, base)
  }
  ctx.stroke()

  ctx.strokeStyle = 'rgba(63, 185, 80, 0.18)'
  ctx.beginPath()
  ctx.moveTo(300, base + 30)
  ctx.lineTo(1300, base + 30)
  ctx.stroke()

  if (isPractice) {
    ctx.save()
    ctx.translate(800, 560)
    ctx.rotate(-Math.PI / 9)
    ctx.fillStyle = 'rgba(232, 196, 90, 0.08)'
    ctx.font = `700 150px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('PRACTICE', 0, 0)
    ctx.restore()
  }

  return new Promise<void>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('PNG unavailable'))
        return
      }
      downloadFile(`${certificate.id}.png`, blob)
      resolve()
    }, 'image/png')
  })
}

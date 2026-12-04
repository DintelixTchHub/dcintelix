export type BlogCreativeFormat = 'feed' | 'vertical'

export type BlogShareContent = {
  title: string
  excerpt: string
  category: string
}

const canvasDimensions: Record<BlogCreativeFormat, { width: number; height: number }> = {
  feed: { width: 1080, height: 1080 },
  vertical: { width: 1080, height: 1920 },
}

const drawRoundedRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void => {
  context.beginPath()
  context.roundRect(x, y, width, height, radius)
}

const wrapText = (
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] => {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line)
      line = word
      if (lines.length === maxLines) break
    } else {
      line = candidate
    }
  }

  if (line && lines.length < maxLines) lines.push(line)
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    const finalLine = lines[lines.length - 1]
    lines[lines.length - 1] = `${finalLine.replace(/[.,!?;:]?$/, '')}...`
  }
  return lines
}

const loadBrandMark = (): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => {
      console.warn('DCintelix logo could not be loaded for the social creative.')
      resolve(null)
    }
    image.src = '/logo2.png'
  })

export const createBlogShareCreative = async (
  blog: BlogShareContent,
  format: BlogCreativeFormat,
): Promise<Blob> => {
  const { width, height } = canvasDimensions[format]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not prepare the share image.')

  await document.fonts.ready

  const background = context.createLinearGradient(0, 0, width, height)
  background.addColorStop(0, '#0F172A')
  background.addColorStop(0.58, '#0D6D63')
  background.addColorStop(1, '#06443E')
  context.fillStyle = background
  context.fillRect(0, 0, width, height)

  context.fillStyle = 'rgba(255,255,255,0.06)'
  context.beginPath()
  context.arc(width * 0.88, height * 0.17, width * 0.28, 0, Math.PI * 2)
  context.fill()
  context.strokeStyle = 'rgba(255,255,255,0.13)'
  context.lineWidth = 2
  context.beginPath()
  context.arc(width * 0.9, height * 0.2, width * 0.35, 0, Math.PI * 2)
  context.stroke()

  const margin = 84
  const logoMark = await loadBrandMark()
  drawRoundedRect(context, margin, margin, 194, 138, 22)
  context.fillStyle = '#FFFFFF'
  context.fill()
  if (logoMark) {
    const scale = Math.min(154 / logoMark.width, 106 / logoMark.height)
    const logoWidth = logoMark.width * scale
    const logoHeight = logoMark.height * scale
    context.drawImage(
      logoMark,
      margin + (194 - logoWidth) / 2,
      margin + (138 - logoHeight) / 2,
      logoWidth,
      logoHeight,
    )
  } else {
    context.fillStyle = '#0D6D63'
    context.font = "700 30px 'Source Sans 3', sans-serif"
    context.fillText('DCINTELIX', margin + 19, margin + 79)
  }

  const contentTop = format === 'feed' ? 312 : 472
  context.fillStyle = '#A7E0D7'
  context.font = "700 28px 'Source Sans 3', sans-serif"
  context.letterSpacing = '3px'
  context.fillText(blog.category.toUpperCase(), margin, contentTop)
  context.letterSpacing = '0px'

  const titleFontSize = format === 'feed' ? 72 : 86
  context.font = `700 ${titleFontSize}px 'Source Sans 3', sans-serif`
  context.fillStyle = '#FFFFFF'
  const titleLines = wrapText(context, blog.title, width - margin * 2, format === 'feed' ? 3 : 6)
  const titleLineHeight = titleFontSize * 1.12
  let textY = contentTop + 112
  for (const line of titleLines) {
    context.fillText(line, margin, textY, width - margin * 2)
    textY += titleLineHeight
  }

  const excerptFontSize = format === 'feed' ? 34 : 40
  context.font = `400 ${excerptFontSize}px 'Source Sans 3', sans-serif`
  context.fillStyle = 'rgba(255,255,255,0.82)'
  const excerptY = textY + (format === 'feed' ? 34 : 54)
  const excerptLines = wrapText(
    context,
    blog.excerpt,
    width - margin * 2,
    format === 'feed' ? 3 : 5,
  )
  for (const [index, line] of excerptLines.entries()) {
    context.fillText(line, margin, excerptY + index * excerptFontSize * 1.42, width - margin * 2)
  }

  const cardY = height - (format === 'feed' ? 240 : 330)
  drawRoundedRect(context, margin, cardY, width - margin * 2, 2, 1)
  context.fillStyle = 'rgba(255,255,255,0.32)'
  context.fill()
  context.fillStyle = '#FFFFFF'
  context.font = "700 30px 'Source Sans 3', sans-serif"
  context.fillText('INNOVATE. BUILD. GROW.', margin, cardY + 68)
  context.fillStyle = 'rgba(255,255,255,0.78)'
  context.font = "400 26px 'Source Sans 3', sans-serif"
  context.fillText('Read more at dcintelix.rw', margin, cardY + 116)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('The share image could not be exported. Please try again.')
  return blob
}

export const downloadBlogShareBlob = (
  blob: Blob,
  title: string,
  format: BlogCreativeFormat,
): void => {
  const objectUrl = URL.createObjectURL(blob)
  const safeTitle = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = `dcintelix-${safeTitle || 'blog'}-${format}.png`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

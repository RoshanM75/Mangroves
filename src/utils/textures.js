import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

export function randomSequence(seed = 15) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Locally generated tileable grain. No remote textures, environment maps or API keys.
const cache = new Map()
export function grain(type) {
  if (cache.has(type)) return cache.get(type)
  const rand = randomSequence()
  const canvas = document.createElement('canvas')
  const size = (canvas.width = canvas.height = 512)
  const ctx = canvas.getContext('2d'),
    image = ctx.createImageData(size, size)
  const mud = type === 'mud',
    bamboo = type === 'bamboo'
  const streak = Array.from({ length: size }, () => rand() - 0.5)
  for (let i = 0; i < size * size; i++) {
    const x = i % size,
      y = Math.floor(i / size)
    const patch =
      Math.sin(x * 0.049 + Math.cos(y * 0.0245) * 1.4) * Math.cos(y * 0.06136) +
      Math.sin(y * 0.03682 - x * 0.02454)
    const b =
      (mud ? 161 : 217) +
      (rand() - 0.5) * (bamboo ? 24 : mud ? 104 : 73) +
      (bamboo ? streak[x] * 42 : patch * (mud ? 19 : 5))
    for (let c = 0; c < 3; c++) image.data[i * 4 + c] = b
    image.data[i * 4 + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  for (let i = 0; i < 11500; i++) {
    const x = rand() * size,
      y = rand() * size,
      a = rand() * Math.PI
    ctx.strokeStyle = rand() < 0.55 ? 'rgba(40,24,8,.23)' : 'rgba(255,246,210,.33)'
    ctx.lineWidth = rand() * 1.55
    ctx.beginPath()
    ctx.moveTo(x, y)
    const length = rand() * (mud ? 4 : bamboo ? 64 : 24)
    ctx.lineTo(x + (bamboo ? 0 : Math.cos(a)) * length, y + (bamboo ? 1 : Math.sin(a)) * length)
    ctx.stroke()
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  cache.set(type, texture)
  return texture
}

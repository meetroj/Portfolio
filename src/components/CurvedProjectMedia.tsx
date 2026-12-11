import { useEffect, useRef, type RefObject } from 'react'
import type { MotionValue } from 'framer-motion'

// A tessellated surface bends the video itself, including its text and edges.
// Each card keeps one video decoder; frames are uploaded only when they change.
const pendingReleases = new WeakMap<HTMLCanvasElement, number>()

const vertexSource = `
  attribute vec2 aUV;
  uniform float uOffset;
  uniform float uFlex;
  uniform float uStride;
  varying vec2 vUV;
  varying float vShade;
  void main() {
    // One stationary ribbon shape spans the gallery. Cards travel through it;
    // changing the selected project never scales the whole card.
    float worldX = aUV.x - .5 + uOffset * uStride;
    float outside = max(abs(worldX) - (uStride - .5), 0.0);
    float curl = smoothstep(0.0, .5, outside);
    float wave = sin(aUV.x * 3.14159265);
    float y = (aUV.y - .5) * (1.0 + .65 * curl);
    gl_Position = vec4((aUV.x - .5) * 2.0, y * 2.0 / 1.7, 0.0, 1.0);
    vUV = vec2(aUV.x + uFlex * .01 * wave, aUV.y);
    vShade = 1.0 - .035 * curl + .01 * sin(curl * 3.14159265);
  }
`
const fragmentSource = `
  precision mediump float;
  uniform sampler2D uMedia;
  uniform vec2 uFit;
  varying vec2 vUV;
  varying float vShade;
  void main() {
    vec2 uv = (vUV - .5) / uFit + .5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
    vec4 color = texture2D(uMedia, uv);
    gl_FragColor = vec4(color.rgb * vShade, color.a);
  }
`
const vertices = (() => {
  const data: number[] = []
  for (let x = 0; x < 72; x++) {
    for (let y = 0; y < 8; y++) {
      const l = x / 72, r = (x + 1) / 72, b = y / 8, t = (y + 1) / 8
      data.push(l, b, r, b, l, t, l, t, r, b, r, t)
    }
  }
  return new Float32Array(data)
})()

export default function CurvedProjectMedia({ video, videoReady, poster, index, position, bendPosition, stride, enabled }: {
  video: RefObject<HTMLVideoElement | null>
  videoReady: boolean
  poster: string
  index: number
  position: MotionValue<number>
  bendPosition: MotionValue<number>
  stride: number
  enabled: boolean
}) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = canvas.current
    const media = video.current
    if (!element || !enabled) return
    window.clearTimeout(pendingReleases.get(element))
    const gl = element.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: 'low-power' })
    if (!gl) return
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      return shader
    }
    const vertex = compile(gl.VERTEX_SHADER, vertexSource)
    const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource)
    const program = gl.createProgram()!
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
      return
    }
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
    const attribute = gl.getAttribLocation(program, 'aUV')
    gl.enableVertexAttribArray(attribute)
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0)
    const offsetUniform = gl.getUniformLocation(program, 'uOffset')
    const flexUniform = gl.getUniformLocation(program, 'uFlex')
    const strideUniform = gl.getUniformLocation(program, 'uStride')
    const fitUniform = gl.getUniformLocation(program, 'uFit')
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)

    let disposed = false
    let ready = false
    let sourceWidth = 16
    let sourceHeight = 9
    let textureWidth = 0
    let textureHeight = 0
    let animation = 0
    let videoFrame = 0
    let fallbackFrame = 0
    let lastTime = -1
    const draw = () => {
      animation = 0
      if (disposed || !ready || document.hidden || gl.isContextLost()) return
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(offsetUniform, index - position.get())
      gl.uniform1f(flexUniform, Math.max(-0.22, Math.min(0.22, bendPosition.get() - position.get())))
      gl.uniform1f(strideUniform, stride / element.clientWidth)
      const cardRatio = element.clientWidth / (element.clientHeight / 1.7)
      const mediaRatio = sourceWidth / sourceHeight
      gl.uniform2f(fitUniform, Math.min(1, mediaRatio / cardRatio), Math.min(1, cardRatio / mediaRatio))
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 2)
      // Keep the poster visible until the canvas has actually drawn its frame.
      element.classList.add('is-ready')
    }
    const schedule = () => { if (!animation && !disposed) animation = requestAnimationFrame(draw) }
    const upload = (source: TexImageSource, width: number, height: number) => {
      if (disposed || gl.isContextLost()) return
      try {
        if (textureWidth === width && textureHeight === height) {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source)
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
          textureWidth = width
          textureHeight = height
        }
      } catch {
        element.classList.remove('is-ready')
        return
      }
      // Check the first upload without stalling the GPU on every video frame.
      if (!ready && gl.getError() !== gl.NO_ERROR) {
        element.classList.remove('is-ready')
        return
      }
      sourceWidth = width
      sourceHeight = height
      ready = true
      schedule()
    }
    const image = new Image()
    image.onload = () => {
      if (!videoReady || !media || media.readyState < 2) upload(image, image.naturalWidth, image.naturalHeight)
    }
    image.src = poster
    const uploadVideo = () => {
      if (videoReady && media && media.readyState >= 2 && media.currentTime !== lastTime && !document.hidden) {
        lastTime = media.currentTime
        upload(media, media.videoWidth, media.videoHeight)
      }
    }
    const frame = () => {
      if (disposed || !media) return
      uploadVideo()
      videoFrame = media.requestVideoFrameCallback(frame)
    }
    const fallback = () => {
      if (disposed) return
      uploadVideo()
      fallbackFrame = requestAnimationFrame(fallback)
    }
    if (media && videoReady) {
      if ('requestVideoFrameCallback' in media) videoFrame = media.requestVideoFrameCallback(frame)
      else fallbackFrame = requestAnimationFrame(fallback)
      media.addEventListener('loadeddata', uploadVideo)
      uploadVideo()
    }
    const resize = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25)
      const width = Math.max(1, Math.round(element.clientWidth * ratio))
      const height = Math.max(1, Math.round(element.clientHeight * ratio))
      if (element.width !== width || element.height !== height) {
        element.classList.remove('is-ready')
        element.width = width
        element.height = height
      }
      gl.viewport(0, 0, element.width, element.height)
      schedule()
    })
    resize.observe(element)
    const unsubscribe = position.on('change', schedule)
    const unsubscribeBend = bendPosition.on('change', schedule)
    const contextLost = () => element.classList.remove('is-ready')
    element.addEventListener('webglcontextlost', contextLost)
    return () => {
      disposed = true
      unsubscribe()
      unsubscribeBend()
      resize.disconnect()
      image.onload = null
      cancelAnimationFrame(animation)
      cancelAnimationFrame(fallbackFrame)
      if (videoFrame) media?.cancelVideoFrameCallback(videoFrame)
      media?.removeEventListener('loadeddata', uploadVideo)
      element.removeEventListener('webglcontextlost', contextLost)
      element.classList.remove('is-ready')
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
      // Release contexts as cards leave the small rendered window.
      pendingReleases.set(element, window.setTimeout(() => {
        if (!element.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext()
      }, 100))
    }
  }, [video, videoReady, poster, index, position, bendPosition, stride, enabled])

  return <canvas ref={canvas} className="work-curved-media" aria-hidden="true" />
}

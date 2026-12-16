// Ajuste de la portada en el navegador: cualquier foto sale como un JPG de 1280×720 que la API ya acepta.

export const COVER_OUTPUT = { width: 1280, height: 720 }
export const COVER_SOURCE_MAX_BYTES = 30 * 1024 * 1024
export const COVER_MAX_ZOOM = 4

/** mode "fill": la foto llena el marco (se recorta). "fit": se ve completa sobre un fondo difuminado. x/y: -1..1. */
export interface CoverView { mode: "fill" | "fit"; zoom: number; x: number; y: number }

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** Dónde dibujar la foto (w×h) dentro del marco de salida. */
export function coverRect(w: number, h: number, view: CoverView): { dx: number; dy: number; dw: number; dh: number } {
  const { width: W, height: H } = COVER_OUTPUT
  const fill = view.mode === "fill"
  const scale = (fill ? Math.max(W / w, H / h) : Math.min(W / w, H / h)) * (fill ? clamp(view.zoom, 1, COVER_MAX_ZOOM) : 1)
  const dw = w * scale
  const dh = h * scale
  const x = fill ? clamp(view.x, -1, 1) : 0
  const y = fill ? clamp(view.y, -1, 1) : 0
  return { dx: ((W - dw) / 2) * (1 - x), dy: ((H - dh) / 2) * (1 - y), dw, dh }
}

/** La foto se ampliará tanto que se notará borrosa. */
export function isLowResolution(w: number, h: number, view: CoverView): boolean {
  return coverRect(w, h, view).dw / w > 2
}

/** Comprobación del archivo que elige la persona (antes de ajustarlo). null = sirve. */
export function validateCoverSource(f: { type: string; size: number }): string | null {
  if (!f.type.startsWith("image/") || f.type === "image/svg+xml") return "Elige un archivo de imagen (una foto)."
  if (f.size === 0) return "El archivo está vacío."
  if (f.size > COVER_SOURCE_MAX_BYTES) return "La foto pesa más de 30 MB."
  return null
}

/** Abre la foto. Falla con formatos que el navegador no sabe leer (p. ej. HEIC fuera de Safari). */
export function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    const fail = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Este navegador no puede abrir esa imagen. Guárdala como JPG o PNG e inténtalo de nuevo."))
    }
    img.onload = () => (img.naturalWidth > 0 && img.naturalHeight > 0 ? resolve(img) : fail())
    img.onerror = fail
    img.src = url
  })
}

/** Dibuja la portada tal como quedará: la vista previa y el archivo subido son este mismo lienzo. */
export function drawCover(canvas: HTMLCanvasElement, img: HTMLImageElement, view: CoverView): void {
  const { width: W, height: H } = COVER_OUTPUT
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  ctx.imageSmoothingQuality = "high"
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, W, H)
  const w = img.naturalWidth
  const h = img.naturalHeight
  if (view.mode === "fit") {
    // Desenfoque reduciendo y ampliando (ctx.filter no está en todos los navegadores)
    const small = document.createElement("canvas")
    small.width = 32
    small.height = 18
    const back = coverRect(w, h, { mode: "fill", zoom: 1, x: 0, y: 0 })
    const k = small.width / W
    small.getContext("2d")?.drawImage(img, back.dx * k, back.dy * k, back.dw * k, back.dh * k)
    ctx.drawImage(small, 0, 0, W, H)
    ctx.fillStyle = "rgba(255,255,255,.25)"
    ctx.fillRect(0, 0, W, H)
  }
  const r = coverRect(w, h, view)
  ctx.drawImage(img, r.dx, r.dy, r.dw, r.dh)
}

export function canvasToFile(canvas: HTMLCanvasElement): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(new File([blob], "portada.jpg", { type: "image/jpeg" })) : reject(new Error("No se pudo preparar la imagen."))),
      "image/jpeg",
      0.9,
    )
  })
}

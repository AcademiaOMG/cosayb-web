"use client"

import { useEffect, useRef, useState } from "react"
import { Button, Chip } from "@/components/lms/ui"
import { COVER_MAX_ZOOM, canvasToFile, coverRect, drawCover, isLowResolution, type CoverView } from "@/lib/lms/coverImage"
import { toast } from "@/lib/toast"
import { Dialog, errMsg } from "./kit"

const START: CoverView = { mode: "fill", zoom: 1, x: 0, y: 0 }
const STEP = 0.05

/** Ajuste de la portada: se arrastra y se acerca la foto, o se muestra completa. Lo que se ve es lo que se sube. */
export default function CoverEditor({ image, onCancel, onDone }: { image: HTMLImageElement; onCancel: () => void; onDone: (file: File) => void }) {
  const [view, setView] = useState<CoverView>(START)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const fill = view.mode === "fill"

  useEffect(() => {
    if (canvas.current) drawCover(canvas.current, image, view)
  }, [image, view])

  /** Desplaza la foto (en píxeles del lienzo de salida) sin dejar huecos. */
  function move(px: number, py: number) {
    setView((v) => {
      const el = canvas.current
      if (!el || v.mode !== "fill") return v
      const r = coverRect(image.naturalWidth, image.naturalHeight, v)
      const spareX = (r.dw - el.width) / 2
      const spareY = (r.dh - el.height) / 2
      const next = (cur: number, delta: number, spare: number) => (spare > 0.5 ? Math.min(1, Math.max(-1, cur + delta / spare)) : 0)
      return { ...v, x: next(v.x, px, spareX), y: next(v.y, py, spareY) }
    })
  }

  async function accept() {
    if (!canvas.current) return
    try {
      onDone(await canvasToFile(canvas.current))
    } catch (e) {
      toast.error(errMsg(e))
    }
  }

  return (
    <Dialog
      open
      wide
      onClose={onCancel}
      title="Ajusta la portada"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
          <Button onClick={() => void accept()}>Usar esta imagen</Button>
        </>
      }
    >
      <div className="flex flex-wrap gap-2">
        <Chip pressed={fill} onClick={() => setView(START)}>Llenar el marco</Chip>
        <Chip pressed={!fill} onClick={() => setView({ ...START, mode: "fit" })}>Imagen completa</Chip>
      </div>
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label={fill ? "Vista previa de la portada. Arrastra o usa las flechas para mover la foto." : "Vista previa de la portada con la imagen completa."}
        className="mt-3 block w-full rounded-2xl"
        style={{ aspectRatio: "16 / 9", cursor: fill ? "grab" : "default", touchAction: "none" }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          const k = e.currentTarget.width / e.currentTarget.clientWidth
          move((e.clientX - drag.current.x) * k, (e.clientY - drag.current.y) * k)
          drag.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={(e) => {
          const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
          if (!d) return
          e.preventDefault()
          move(d[0] * STEP * e.currentTarget.width, d[1] * STEP * e.currentTarget.height)
        }}
      />
      {fill && (
        <label className="mt-3 flex items-center gap-3">
          <span className="l-hint shrink-0">Acercar</span>
          <input type="range" className="w-full" min={1} max={COVER_MAX_ZOOM} step={0.01} value={view.zoom} onChange={(e) => setView((v) => ({ ...v, zoom: Number(e.target.value) }))} />
        </label>
      )}
      <p className="l-hint mt-2">{fill ? "Arrastra la foto para encuadrarla." : "Se ve toda la foto; los espacios libres se rellenan con un fondo difuminado."}</p>
      {isLowResolution(image.naturalWidth, image.naturalHeight, view) && (
        <p className="l-hint mt-1" role="status">La foto es pequeña y puede verse borrosa. Si tienes una más grande, úsala.</p>
      )}
    </Dialog>
  )
}

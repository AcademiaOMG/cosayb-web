"use client"

import { useEffect, useRef, useState } from "react"
import { ImagePlus, Trash2 } from "lucide-react"
import { Button } from "@/components/lms/ui"
import { loadImage, validateCoverSource } from "@/lib/lms/coverImage"
import { toast } from "@/lib/toast"
import CoverEditor from "./CoverEditor"
import { errMsg } from "./kit"

/** Elige y encuadra la portada antes de que el curso exista; se sube al crearlo. */
export default function CoverField({ file, onChange }: { file: File | null; onChange: (file: File | null) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const preview = useRef<HTMLImageElement>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!file || !preview.current) return
    const url = URL.createObjectURL(file)
    preview.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  async function pick(picked: File | undefined) {
    if (input.current) input.current.value = ""
    if (!picked) return
    const bad = validateCoverSource(picked)
    if (bad) return void toast.warning(bad)
    try {
      setImage(await loadImage(picked))
    } catch (e) {
      toast.warning(errMsg(e))
    }
  }

  function closeEditor() {
    if (image) URL.revokeObjectURL(image.src)
    setImage(null)
  }

  return (
    <div>
      <p className="l-label">Portada propia (opcional)</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:) */}
      {file && <img ref={preview} alt="Portada elegida" className="mt-2 block w-full max-w-xs rounded-2xl" style={{ aspectRatio: "16 / 9" }} />}
      <p className="l-hint mt-1">Sube cualquier foto y encuádrala. Si no subes una, se usa la ilustración de abajo.</p>
      <input ref={input} type="file" accept="image/*" className="sr-only" aria-label="Elegir imagen de portada" tabIndex={-1} onChange={(e) => void pick(e.target.files?.[0])} />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="soft" onClick={() => input.current?.click()}>
          <ImagePlus size={16} aria-hidden="true" /> {file ? "Cambiar imagen" : "Subir imagen"}
        </Button>
        {file && (
          <Button variant="ghost" onClick={() => onChange(null)}>
            <Trash2 size={16} aria-hidden="true" /> Quitar
          </Button>
        )}
      </div>
      {image && (
        <CoverEditor image={image} onCancel={closeEditor} onDone={(f) => { closeEditor(); onChange(f) }} />
      )}
    </div>
  )
}

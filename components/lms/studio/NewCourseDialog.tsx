"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { mutate as globalMutate } from "swr"
import { Button } from "@/components/lms/ui"
import { usePaths } from "@/components/lms/shell/area"
import { lms } from "@/lib/lms/api"
import { createCourseWithCover } from "@/lib/lms/createCourse"
import { lmsKeys, useLmsAccess } from "@/lib/lms/hooks"
import { slugify, validateSlug } from "@/lib/lms/validation"
import { toast } from "@/lib/toast"
import type { CourseMeta } from "@/lib/lms/types"
import CoverField from "./CoverField"
import { CourseMetaForm, CoverArtPicker, DEFAULT_META } from "./forms"
import { AreaField, Dialog, SwitchRow, TextField, errMsg } from "./kit"

export default function NewCourseDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const paths = usePaths()
  const isAdmin = Boolean(useLmsAccess().data?.isAdmin)
  const [f, setF] = useState({ title: "", slug: "", description: "", includedInAcademia: true })
  const [meta, setMeta] = useState<CourseMeta>(DEFAULT_META)
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [cover, setCover] = useState<File | null>(null)
  const slug = touched ? f.slug : slugify(f.title)
  const slugError = slug ? validateSlug(slug) : null

  async function create() {
    if (!f.title.trim() || !slug || slugError) return toast.warning("Completa el título y un identificador válido.")
    setBusy(true)
    try {
      const { course: c, coverError } = await createCourseWithCover(
        () => lms.admin.createCourse({ title: f.title.trim(), slug, description: f.description.trim(), includedInAcademia: f.includedInAcademia, ...meta }),
        lms.admin.setCover,
        cover
      )
      if (coverError) toast.warning(`El curso se creó, pero la portada no se subió: ${errMsg(coverError)} Súbela desde Ajustes.`)
      await globalMutate(lmsKeys.overview)
      router.push(paths.course(c.id))
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} wide title="Nuevo curso" footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button onClick={create} loading={busy}>Crear y editar</Button></>}>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <TextField label="Título" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={200} autoFocus />
          <TextField label="Identificador en la URL" value={slug} onChange={(e) => { setTouched(true); setF({ ...f, slug: e.target.value }) }} error={slugError} />
          <AreaField label="Descripción" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={5000} rows={3} />
          <CourseMetaForm value={meta} onChange={setMeta} withArt={false} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <CoverField file={cover} onChange={setCover} />
          {!cover && <CoverArtPicker value={meta.coverKey} onChange={(coverKey) => setMeta({ ...meta, coverKey })} />}
          {isAdmin ? (
            <SwitchRow checked={f.includedInAcademia} onChange={(v) => setF({ ...f, includedInAcademia: v })} label="Incluido en el plan Academia" hint="Los negocios con ese plan acceden sin matrícula." />
          ) : (
            <p className="l-hint">El curso se crea fuera del plan Academia; solo un administrador lo incluye.</p>
          )}
        </div>
      </div>
    </Dialog>
  )
}

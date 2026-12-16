"use client"

import { useState } from "react"
import Cover, { COVER_KEYS } from "@/components/lms/art/Cover"
import { LEVEL_LABEL } from "@/lib/lms/format"
import { parseTags } from "@/lib/lms/tags"
import type { CourseLevel, CourseMeta } from "@/lib/lms/types"
import { useCategories } from "@/lib/lms/hooks"
import { SelectField, TextField } from "./kit"

export const DEFAULT_META: CourseMeta = { category: "General", level: "beginner", durationMinutes: 0, tags: [], coverKey: "cocina", instructorName: "Academia OMG" }

function TagsField({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [text, setText] = useState(tags.join(", "))
  return (
    <TextField
      label="Etiquetas"
      hint="Separadas por coma, máximo 8."
      value={text}
      onChange={(e) => { setText(e.target.value); onChange(parseTags(e.target.value)) }}
      onBlur={() => setText(parseTags(text).join(", "))}
    />
  )
}

/** Ilustración que se muestra cuando el curso no tiene imagen propia. */
export function CoverArtPicker({ value, onChange }: { value: string; onChange: (coverKey: string) => void }) {
  return (
    <fieldset>
      <legend className="l-label">Portada ilustrada</legend>
      <p className="l-hint mb-2">Se usa si no subes una imagen propia.</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {COVER_KEYS.map((k) => (
          <label key={k} className="relative cursor-pointer overflow-hidden rounded-2xl border-2 focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-[var(--l-brand)]" style={{ borderColor: value === k ? "var(--l-brand)" : "transparent" }}>
            <input type="radio" name="cover" className="sr-only" checked={value === k} onChange={() => onChange(k)} aria-label={`Portada ${k}`} />
            <Cover coverKey={k} className="block h-auto w-full" />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Metadatos de catálogo: categoría, nivel, duración, etiquetas, portada ilustrada e instructor visible. */
export function CourseMetaForm({ value, onChange, withArt = true }: { value: CourseMeta; onChange: (v: CourseMeta) => void; withArt?: boolean }) {
  const { data: cats } = useCategories()
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField label="Categoría" list="lms-categories" value={value.category} onChange={(e) => onChange({ ...value, category: e.target.value })} maxLength={40} />
        <datalist id="lms-categories">{cats?.map((c) => <option key={c.slug} value={c.name} />)}</datalist>
        <TextField label="Instructor visible" value={value.instructorName} onChange={(e) => onChange({ ...value, instructorName: e.target.value })} maxLength={80} />
        <SelectField
          label="Nivel"
          value={value.level}
          onChange={(e) => onChange({ ...value, level: e.target.value as CourseLevel })}
          options={(Object.keys(LEVEL_LABEL) as CourseLevel[]).map((l) => ({ value: l, label: LEVEL_LABEL[l] }))}
        />
        <TextField
          label="Duración estimada (minutos)"
          type="number"
          min={0}
          max={100000}
          value={value.durationMinutes}
          onChange={(e) => onChange({ ...value, durationMinutes: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
        />
      </div>
      <TagsField tags={value.tags} onChange={(tags) => onChange({ ...value, tags })} />
      {withArt && <CoverArtPicker value={value.coverKey} onChange={(coverKey) => onChange({ ...value, coverKey })} />}
    </div>
  )
}

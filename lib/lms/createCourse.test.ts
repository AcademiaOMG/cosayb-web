import { describe, expect, it, vi } from "vitest"
import { createCourseWithCover } from "./createCourse"

const course = { id: "c1" }
const file = new Blob(["x"])

describe("createCourseWithCover", () => {
  it("sin imagen solo crea el curso", async () => {
    const setCover = vi.fn()
    const r = await createCourseWithCover(async () => course, setCover, null)
    expect(r).toEqual({ course, coverError: null })
    expect(setCover).not.toHaveBeenCalled()
  })

  it("con imagen la sube al curso recién creado", async () => {
    const setCover = vi.fn().mockResolvedValue({})
    const r = await createCourseWithCover(async () => course, setCover, file)
    expect(setCover).toHaveBeenCalledWith("c1", file)
    expect(r.coverError).toBeNull()
  })

  it("si falla la portada, el curso creado no se pierde", async () => {
    const boom = new Error("sin espacio")
    const r = await createCourseWithCover(async () => course, vi.fn().mockRejectedValue(boom), file)
    expect(r).toEqual({ course, coverError: boom })
  })

  it("si falla la creación no intenta subir nada", async () => {
    const setCover = vi.fn()
    await expect(createCourseWithCover(async () => Promise.reject(new Error("slug repetido")), setCover, file)).rejects.toThrow("slug repetido")
    expect(setCover).not.toHaveBeenCalled()
  })
})

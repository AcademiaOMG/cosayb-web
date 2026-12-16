import { describe, expect, it } from "vitest"
import { COVER_OUTPUT, coverRect, isLowResolution, validateCoverSource } from "./coverImage"

const { width: W, height: H } = COVER_OUTPUT
const view = { mode: "fill" as const, zoom: 1, x: 0, y: 0 }

describe("coverRect", () => {
  it("llenar: cubre todo el marco sin deformar, venga la foto como venga", () => {
    for (const [w, h] of [[4000, 3000], [3000, 4000], [300, 200], [8000, 800], [1000, 1000]]) {
      const r = coverRect(w, h, view)
      expect(r.dw).toBeGreaterThanOrEqual(W - 0.001)
      expect(r.dh).toBeGreaterThanOrEqual(H - 0.001)
      expect(r.dw / r.dh).toBeCloseTo(w / h, 5)
      expect(r.dx).toBeCloseTo((W - r.dw) / 2, 5)
    }
  })
  it("mover nunca deja huecos, aunque se pida más de la cuenta", () => {
    for (const [x, y] of [[-1, -1], [1, 1], [-9, 9]]) {
      const r = coverRect(3000, 4000, { ...view, zoom: 2, x, y })
      expect(r.dx).toBeLessThanOrEqual(0.001)
      expect(r.dy).toBeLessThanOrEqual(0.001)
      expect(r.dx + r.dw).toBeGreaterThanOrEqual(W - 0.001)
      expect(r.dy + r.dh).toBeGreaterThanOrEqual(H - 0.001)
    }
  })
  it("x = 1 muestra el borde izquierdo (la imagen se arrastró a la derecha)", () => {
    expect(coverRect(4000, 1000, { ...view, x: 1 }).dx).toBeCloseTo(0, 5)
  })
  it("completa: la foto entera cabe en el marco y queda centrada", () => {
    const r = coverRect(1000, 2000, { mode: "fit", zoom: 3, x: 1, y: 1 })
    expect(r.dh).toBeCloseTo(H, 5)
    expect(r.dw).toBeCloseTo(H / 2, 5)
    expect(r.dx).toBeCloseTo((W - r.dw) / 2, 5)
    expect(r.dy).toBeCloseTo(0, 5)
  })
})

describe("origen de la portada", () => {
  it("acepta fotos grandes y de cualquier forma; rechaza lo que no es una foto", () => {
    expect(validateCoverSource({ type: "image/jpeg", size: 12 * 1024 * 1024 })).toBeNull()
    expect(validateCoverSource({ type: "image/gif", size: 10 })).toBeNull()
    expect(validateCoverSource({ type: "application/pdf", size: 10 })).toMatch(/imagen/)
    expect(validateCoverSource({ type: "image/svg+xml", size: 10 })).toMatch(/imagen/)
    expect(validateCoverSource({ type: "image/png", size: 0 })).toMatch(/vacío/)
    expect(validateCoverSource({ type: "image/png", size: 31 * 1024 * 1024 })).toMatch(/30 MB/)
  })
  it("avisa cuando la foto va a verse borrosa, sin bloquearla", () => {
    expect(isLowResolution(300, 200, view)).toBe(true)
    expect(isLowResolution(4000, 3000, view)).toBe(false)
    expect(isLowResolution(1280, 720, { ...view, zoom: 3 })).toBe(true)
  })
})

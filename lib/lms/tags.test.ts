import { describe, expect, it } from "vitest"
import { parseTags } from "./tags"

describe("parseTags", () => {
  it("separa por comas y conserva las palabras con espacios", () => {
    expect(parseTags("costos, control de mermas ,  ")).toEqual(["costos", "control de mermas"])
  })
  it("respeta los límites del servidor: 8 etiquetas de 30 caracteres", () => {
    expect(parseTags("a,b,c,d,e,f,g,h,i")).toHaveLength(8)
    expect(parseTags("x".repeat(40))).toEqual(["x".repeat(30)])
  })
})

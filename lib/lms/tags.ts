/** Etiquetas escritas separadas por comas, dentro de los límites del servidor (8 de hasta 30 caracteres). */
export function parseTags(text: string): string[] {
  return text.split(",").map((t) => t.trim().slice(0, 30).trim()).filter(Boolean).slice(0, 8)
}

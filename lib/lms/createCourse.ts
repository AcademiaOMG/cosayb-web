/**
 * Crea el curso y, si se eligió imagen, la sube. Un fallo de la portada no deshace el curso:
 * se devuelve el error para avisar y poder subirla después desde Ajustes.
 */
export async function createCourseWithCover<C extends { id: string }>(
  create: () => Promise<C>,
  setCover: (courseId: string, file: Blob) => Promise<unknown>,
  file: Blob | null
): Promise<{ course: C; coverError: unknown }> {
  const course = await create()
  if (!file) return { course, coverError: null }
  try {
    await setCover(course.id, file)
    return { course, coverError: null }
  } catch (coverError) {
    return { course, coverError }
  }
}

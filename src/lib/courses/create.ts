import { courseSchema, type CourseUnit } from "./schema.ts";
import { COURSE_NAME_MAX_LENGTH } from "./edit.ts";

export const COURSE_CREATE_MESSAGES = {
  nameRequired: "Ingresa el nombre del curso.",
  nameTooLong: `El nombre puede tener hasta ${COURSE_NAME_MAX_LENGTH} caracteres`,
} as const;

export type CourseCreateResult =
  | { ok: true; course: { name: string; units: CourseUnit[] } }
  | { ok: false; message: string };

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

// HU28: valida lo que manda el formulario de «Crear curso» y lo deja en la forma que guarda el curso.
// Solo hace falta el nombre, con el mismo límite que la edición: el curso nace sin unidades y se las
// agrega después con «Editar curso». Se copia solo el nombre; lo demás que llegue (units, createdAt...) se ignora.
export function normalizeNewCourse(input: unknown): CourseCreateResult {
  const root = asRecord(input);
  const name = typeof root?.name === "string" ? root.name.trim() : "";

  if (!name) return { ok: false, message: COURSE_CREATE_MESSAGES.nameRequired };
  if (name.length > COURSE_NAME_MAX_LENGTH) return { ok: false, message: COURSE_CREATE_MESSAGES.nameTooLong };

  // El esquema del curso es la última barrera: lo que se guarda siempre lo puede leer la HU07
  return { ok: true, course: courseSchema.parse({ name, units: [] }) };
}

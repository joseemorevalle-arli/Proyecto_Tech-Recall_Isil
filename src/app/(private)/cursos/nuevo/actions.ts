"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { FieldValue } from "firebase-admin/firestore";
import { requireSession } from "@/lib/auth/session";
import { normalizeNewCourse } from "@/lib/courses/create";
import { adminDb } from "@/lib/firebase/admin";

export type CreateCourseState = { nameError?: string; formError?: string };

const GENERIC_ERROR = "No pudimos guardar el curso. Inténtalo de nuevo en unos minutos.";

// HU28: crea un curso a mano, solo con el nombre. Queda sin unidades: se agregan después con «Editar curso».
// No usa la IA, así que no exige el correo verificado (eso solo lo hace la generación desde el sílabo, HU06).
export async function createCourseAction(
  _prevState: CreateCourseState,
  formData: FormData,
): Promise<CreateCourseState> {
  // 1. Sesión: el uid sale de la cookie verificada, nunca del formulario
  const { uid } = await requireSession();

  // 2. Validar en el servidor (no confiamos en lo que manda el navegador)
  const created = normalizeNewCourse(Object.fromEntries(formData));
  if (!created.ok) return { nameError: created.message };

  // 3. Se guarda en la cuenta del estudiante, igual que un curso generado desde el sílabo
  let courseId: string;
  try {
    const docRef = await adminDb()
      .collection("users")
      .doc(uid)
      .collection("courses")
      .add({ name: created.course.name, units: created.course.units, createdAt: FieldValue.serverTimestamp() });
    courseId = docRef.id;
  } catch (error) {
    console.error("Error al crear el curso:", error instanceof Error ? error.name : "desconocido");
    return { formError: GENERIC_ERROR };
  }

  // 4. Actualiza «Mis cursos» y abre el curso recién creado.
  // redirect() va fuera del try/catch porque funciona lanzando una excepción.
  revalidatePath("/cursos");
  redirect(`/cursos/${courseId}`);
}

"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { deleteSummaryStructure, saveSummaryStructure } from "@/lib/config/summary-structure-store";
import { parseStructure } from "@/lib/summary/structure";

// Mensajes que ve el administrador. No se exporta: un archivo "use server" solo puede exportar funciones async.
const MESSAGES = {
  saveFailed: "No pudimos guardar la estructura. La anterior sigue en uso. Inténtalo de nuevo en unos minutos.",
  resetFailed: "No pudimos restablecer la estructura. La actual sigue en uso. Inténtalo de nuevo en unos minutos.",
} as const;

const PAGE_PATH = "/administracion/estructura-resumen";

export type SaveStructureState = { status?: "saved"; fieldErrors?: Record<string, string>; formError?: string };
export type ResetStructureState = { status?: "reset"; formError?: string };

// Guarda la estructura con la que se generan los resúmenes nuevos de toda la aplicación.
// `raw` llega del navegador: se revisa completo aquí, sin confiar en lo que validó el formulario.
export async function saveSummaryStructureAction(raw: unknown): Promise<SaveStructureState> {
  // Fuera del try/catch: sin sesión redirige a iniciar sesión y sin el rol responde «no encontrada»
  const { uid } = await requireAdmin();

  const parsed = parseStructure(raw);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, formError: parsed.formError };

  try {
    await saveSummaryStructure(parsed.structure, uid);
  } catch (error) {
    // Solo el nombre del error: el mensaje podría traer datos de la petición
    console.error("Error al guardar la estructura del resumen:", error instanceof Error ? error.name : "desconocido");
    return { formError: MESSAGES.saveFailed };
  }

  revalidatePath(PAGE_PATH);
  return { status: "saved" };
}

// Quita la estructura guardada: los resúmenes nuevos vuelven a la estructura por defecto.
export async function resetSummaryStructureAction(): Promise<ResetStructureState> {
  await requireAdmin();

  try {
    await deleteSummaryStructure();
  } catch (error) {
    console.error("Error al restablecer la estructura del resumen:", error instanceof Error ? error.name : "desconocido");
    return { formError: MESSAGES.resetFailed };
  }

  revalidatePath(PAGE_PATH);
  return { status: "reset" };
}

"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { validateGeminiKey } from "@/lib/config/gemini-key";
import { deleteGeminiKey, saveGeminiKey } from "@/lib/config/gemini-key-store";

// Mensajes que ve el administrador. No se exporta: un archivo "use server" solo puede exportar funciones async.
const MESSAGES = {
  noEncryptionKey:
    "No se pudo guardar: al servidor le falta la clave de cifrado. Agrega la variable de entorno CONFIG_ENCRYPTION_KEY y reinicia la aplicación.",
  saveFailed: "No pudimos guardar la clave. La anterior sigue en uso. Inténtalo de nuevo en unos minutos.",
  removeFailed: "No pudimos quitar la clave. Sigue en uso. Inténtalo de nuevo en unos minutos.",
} as const;

const PAGE_PATH = "/administracion/clave-gemini";

export type SaveGeminiKeyState = { status?: "saved"; fieldError?: string; formError?: string };
export type RemoveGeminiKeyState = { formError?: string };

// Guarda (o reemplaza) la clave de Gemini de toda la aplicación. La clave no se devuelve ni se registra.
export async function saveGeminiKeyAction(
  _prevState: SaveGeminiKeyState,
  formData: FormData,
): Promise<SaveGeminiKeyState> {
  // Fuera del try/catch: sin sesión redirige a iniciar sesión y sin el rol responde «no encontrada»
  const { uid } = await requireAdmin();

  const parsed = validateGeminiKey(formData.get("apiKey"));
  if (!parsed.ok) return { fieldError: parsed.message };

  try {
    const result = await saveGeminiKey(parsed.key, uid);
    if (result === "no-encryption-key") return { formError: MESSAGES.noEncryptionKey };
  } catch (error) {
    // Solo el nombre del error: el mensaje podría traer datos de la petición
    console.error("Error al guardar la clave de Gemini:", error instanceof Error ? error.name : "desconocido");
    return { formError: MESSAGES.saveFailed };
  }

  revalidatePath(PAGE_PATH);
  return { status: "saved" };
}

// Quita la clave guardada: vuelve a regir la del servidor (GEMINI_API_KEY).
// No recibe datos del formulario: no hay nada que elegir, solo confirmar.
export async function removeGeminiKeyAction(): Promise<RemoveGeminiKeyState> {
  await requireAdmin();

  try {
    await deleteGeminiKey();
  } catch (error) {
    console.error("Error al quitar la clave de Gemini:", error instanceof Error ? error.name : "desconocido");
    return { formError: MESSAGES.removeFailed };
  }

  revalidatePath(PAGE_PATH);
  return {};
}

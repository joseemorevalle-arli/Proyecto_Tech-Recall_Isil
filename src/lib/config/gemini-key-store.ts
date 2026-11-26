import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { GEMINI_KEY_CONTEXT, maskGeminiKey, resolveGeminiKey, type GeminiKeySource } from "./gemini-key";
import { parseEncryptionKey, sealSecret } from "./secret-box";

// Almacén de la clave de Gemini: es el único archivo que lee GEMINI_API_KEY y el documento config/gemini.
// La clave se guarda cifrada con CONFIG_ENCRYPTION_KEY (variable de entorno, 32 bytes en base64).
// Nunca se devuelve completa al navegador ni se escribe en los registros.

const encryptionKey = () => parseEncryptionKey(process.env.CONFIG_ENCRYPTION_KEY);

// Documento config/gemini, o null si todavía no se cargó ninguna clave
async function readStoredDoc(): Promise<FirebaseFirestore.DocumentData | null> {
  const snapshot = await adminDb().doc(GEMINI_KEY_CONTEXT).get();
  return snapshot.exists ? (snapshot.data() ?? null) : null;
}

// La clave que usan las generaciones (curso, resumen y cuestionario), o null si no hay ninguna.
// Se consulta en cada generación: cambiarla desde el panel aplica de inmediato.
export async function getGeminiApiKey(): Promise<string | null> {
  const resolved = await resolveGeminiKey({
    readStored: readStoredDoc,
    encryptionKey: encryptionKey(),
    envKey: process.env.GEMINI_API_KEY,
  });
  return resolved.key;
}

export type GeminiKeyStatus = {
  source: GeminiKeySource;
  maskedKey: string | null; // solo los últimos 4 caracteres de la clave en uso
  hasStored: boolean; // hay un documento guardado, se pueda leer o no
  storedUnreadable: boolean;
  encryptionReady: boolean; // CONFIG_ENCRYPTION_KEY está configurada: se puede guardar
  updatedAt: Date | null;
};

// Estado para la pantalla del panel. Quien la llama ya comprobó el rol con requireAdmin().
export async function getGeminiKeyStatus(): Promise<GeminiKeyStatus> {
  const key = encryptionKey();
  let doc: FirebaseFirestore.DocumentData | null = null;
  let readFailed = false;

  try {
    doc = await readStoredDoc();
  } catch (error) {
    console.error("No se pudo consultar la clave de Gemini guardada:", error instanceof Error ? error.name : "desconocido");
    readFailed = true;
  }

  const resolved = await resolveGeminiKey({
    readStored: async () => doc,
    encryptionKey: key,
    envKey: process.env.GEMINI_API_KEY,
  });

  const updatedAt = doc?.updatedAt;
  return {
    source: resolved.source,
    maskedKey: resolved.key ? maskGeminiKey(resolved.key) : null,
    hasStored: doc !== null,
    storedUnreadable: resolved.storedUnreadable || readFailed,
    encryptionReady: key !== null,
    updatedAt: updatedAt instanceof Timestamp ? updatedAt.toDate() : null,
  };
}

// Guarda la clave cifrada. Devuelve "no-encryption-key" si el servidor no tiene con qué cifrarla.
export async function saveGeminiKey(apiKey: string, adminUid: string): Promise<"saved" | "no-encryption-key"> {
  const key = encryptionKey();
  if (!key) return "no-encryption-key";

  await adminDb()
    .doc(GEMINI_KEY_CONTEXT)
    .set({
      ...sealSecret(apiKey, key, GEMINI_KEY_CONTEXT),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: adminUid, // quién la cambió por última vez
    });
  return "saved";
}

// Quita la clave guardada: vuelve a regir la del servidor
export async function deleteGeminiKey(): Promise<void> {
  await adminDb().doc(GEMINI_KEY_CONTEXT).delete();
}

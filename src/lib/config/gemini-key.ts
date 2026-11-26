import { openSecret } from "./secret-box.ts";

// Reglas puras de la clave de Gemini (sin Firebase, para poder probarlas solas).
// La clave vale para toda la aplicación: un administrador la carga desde el panel y se guarda cifrada.

// Documento de Firestore donde vive la clave cifrada. También se usa como contexto del cifrado:
// el dato solo se puede leer si está en este documento.
export const GEMINI_KEY_CONTEXT = "config/gemini";

// Mensajes que ve el administrador en el formulario
export const GEMINI_KEY_MESSAGES = {
  required: "Ingresa la clave de Gemini.",
  invalid: "La clave no tiene un formato válido. Cópiala completa desde Google AI Studio, sin espacios.",
} as const;

export type GeminiKeyValidation = { ok: true; key: string } | { ok: false; message: string };

// Revisa lo que llega del formulario. No consulta a Gemini: solo descarta lo que claramente no es una clave.
export function validateGeminiKey(raw: unknown): GeminiKeyValidation {
  if (raw === null || raw === undefined) return { ok: false, message: GEMINI_KEY_MESSAGES.required };
  if (typeof raw !== "string") return { ok: false, message: GEMINI_KEY_MESSAGES.invalid };

  const key = raw.trim();
  if (!key) return { ok: false, message: GEMINI_KEY_MESSAGES.required };
  // Entre 20 y 200 caracteres y sin espacios en medio
  if (!/^\S{20,200}$/.test(key)) return { ok: false, message: GEMINI_KEY_MESSAGES.invalid };
  return { ok: true, key };
}

// Lo único de la clave que se muestra en pantalla: sus últimos 4 caracteres.
// De una clave corta no se muestra nada: 4 caracteres serían la clave entera o buena parte de ella.
const MIN_LENGTH_TO_SHOW_ENDING = 12;

export function maskGeminiKey(key: string): string {
  const ending = key.length >= MIN_LENGTH_TO_SHOW_ENDING ? key.slice(-4) : "";
  return `••••••••${ending}`;
}

export type GeminiKeySource = "stored" | "env" | "none";

export type ResolvedGeminiKey = {
  key: string | null;
  source: GeminiKeySource; // "stored" = cargada desde el panel, "env" = variable del servidor
  storedUnreadable: boolean; // hay una clave guardada (o no se pudo consultar) y no se pudo leer
};

// Decide qué clave usa la aplicación: la guardada desde el panel y, si no hay o no se puede leer,
// la del servidor (GEMINI_API_KEY). Nunca lanza: un problema con la guardada no tumba las generaciones.
export async function resolveGeminiKey({
  readStored,
  encryptionKey,
  envKey,
}: {
  readStored: () => Promise<unknown>;
  encryptionKey: Buffer | null;
  envKey: string | undefined;
}): Promise<ResolvedGeminiKey> {
  let stored: string | null = null;
  let storedUnreadable = false;

  try {
    const doc = await readStored();
    if (doc !== null && doc !== undefined) {
      stored = encryptionKey ? openSecret(doc, encryptionKey, GEMINI_KEY_CONTEXT) : null;
      storedUnreadable = stored === null;
      if (storedUnreadable) {
        // Queda en los registros del servidor, no solo en el panel: la aplicación sigue con otra clave.
        // Sin datos de la clave: solo el motivo.
        console.error(
          "La clave de Gemini guardada no se puede leer:",
          encryptionKey ? "el dato no corresponde a la clave de cifrado actual" : "falta CONFIG_ENCRYPTION_KEY",
        );
      }
    }
  } catch (error) {
    // Solo el nombre del error: el mensaje podría traer rutas o datos de la petición
    console.error("No se pudo consultar la clave de Gemini guardada:", error instanceof Error ? error.name : "desconocido");
    storedUnreadable = true;
  }

  if (stored) return { key: stored, source: "stored", storedUnreadable: false };

  // La clave del servidor se usa tal cual está en la variable, como antes de existir el panel
  if (envKey) return { key: envKey, source: "env", storedUnreadable };
  return { key: null, source: "none", storedUnreadable };
}

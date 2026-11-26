import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Cifrado de secretos que se guardan en la base de datos (sin Firebase, para poder probarlo solo).
// AES-256-GCM: además de cifrar, detecta si alguien alteró el dato guardado.
// Solo se importa desde el servidor: usa node:crypto, que no existe en el navegador.
const ALGORITHM = "aes-256-gcm";
const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;

// Lo que se guarda en Firestore. Todo en base64; "v" permite cambiar el formato más adelante.
export type SealedSecret = { v: 1; iv: string; tag: string; data: string };

// Lee la clave de cifrado de una variable de entorno: 32 bytes en base64. Si falta o está mal, null.
export function parseEncryptionKey(raw: string | null | undefined): Buffer | null {
  const value = raw?.trim();
  if (!value || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  const key = Buffer.from(value, "base64");
  return key.length === KEY_BYTES ? key : null;
}

// Cifra un secreto. "context" dice para qué documento es (por ejemplo "config/gemini"):
// un dato cifrado para un documento no se puede leer si alguien lo copia a otro.
export function sealSecret(plaintext: string, key: Buffer, context: string): SealedSecret {
  const iv = randomBytes(IV_BYTES); // distinto en cada cifrado
  const cipher = createCipheriv(ALGORITHM, key, iv);
  cipher.setAAD(Buffer.from(context, "utf8"));
  const data = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);

  return {
    v: 1,
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: data.toString("base64"),
  };
}

// Descifra lo que se leyó de la base de datos. Devuelve null (nunca lanza) si el dato tiene otra forma,
// fue alterado, es de otro documento o se cifró con otra clave.
export function openSecret(value: unknown, key: Buffer, context: string): string | null {
  if (typeof value !== "object" || value === null) return null;
  const { v, iv, tag, data } = value as Record<string, unknown>;
  if (v !== 1 || typeof iv !== "string" || typeof tag !== "string" || typeof data !== "string") return null;

  const ivBytes = Buffer.from(iv, "base64");
  const tagBytes = Buffer.from(tag, "base64");
  const dataBytes = Buffer.from(data, "base64");
  if (ivBytes.length !== IV_BYTES || tagBytes.length !== TAG_BYTES || dataBytes.length === 0) return null;

  try {
    const decipher = createDecipheriv(ALGORITHM, key, ivBytes);
    decipher.setAAD(Buffer.from(context, "utf8"));
    decipher.setAuthTag(tagBytes);
    return Buffer.concat([decipher.update(dataBytes), decipher.final()]).toString("utf8");
  } catch {
    return null; // la comprobación de integridad falló
  }
}

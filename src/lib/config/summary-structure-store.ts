import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { DEFAULT_STRUCTURE, parseStructure, type SummaryStructure } from "@/lib/summary/structure";

// Almacén de la estructura del resumen: el documento config/summary. La colección config/ está cerrada
// a todo cliente (firestore.rules); solo el servidor la lee y la escribe.
const SUMMARY_STRUCTURE_DOC = "config/summary";

type Stored = { structure: SummaryStructure; isCustom: boolean; unreadable: boolean; updatedAt: Date | null };

async function readStored(): Promise<Stored> {
  const snapshot = await adminDb().doc(SUMMARY_STRUCTURE_DOC).get();
  const data = snapshot.exists ? snapshot.data() : undefined;
  if (!data) return { structure: DEFAULT_STRUCTURE, isCustom: false, unreadable: false, updatedAt: null };

  const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
  const parsed = parseStructure(data);
  if (!parsed.ok) {
    // Un documento alterado o de otra versión no detiene los resúmenes: rige la estructura por defecto
    console.error("La estructura del resumen guardada no es válida: se usa la estructura por defecto.");
    return { structure: DEFAULT_STRUCTURE, isCustom: true, unreadable: true, updatedAt };
  }
  return { structure: parsed.structure, isCustom: true, unreadable: false, updatedAt };
}

// La estructura con la que se genera un resumen nuevo. Se consulta en cada generación:
// cambiarla desde el panel aplica de inmediato y no toca los resúmenes ya guardados.
export async function getSummaryStructure(): Promise<SummaryStructure> {
  return (await readStored()).structure;
}

// `readFailed`: no se pudo consultar la base de datos, así que no se sabe qué estructura rige
export type SummaryStructureStatus = Stored & { readFailed: boolean };

// Estado para la pantalla del panel. Quien la llama ya comprobó el rol con requireAdmin().
export async function getSummaryStructureStatus(): Promise<SummaryStructureStatus> {
  try {
    return { ...(await readStored()), readFailed: false };
  } catch (error) {
    console.error("No se pudo consultar la estructura del resumen:", error instanceof Error ? error.name : "desconocido");
    return { structure: DEFAULT_STRUCTURE, isCustom: false, unreadable: false, updatedAt: null, readFailed: true };
  }
}

// Guarda una estructura ya revisada con parseStructure()
export async function saveSummaryStructure(structure: SummaryStructure, adminUid: string): Promise<void> {
  await adminDb()
    .doc(SUMMARY_STRUCTURE_DOC)
    .set({
      sections: structure.sections,
      extraInstructions: structure.extraInstructions,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: adminUid, // quién la cambió por última vez
    });
}

// Quita la estructura guardada: vuelve a regir la estructura por defecto
export async function deleteSummaryStructure(): Promise<void> {
  await adminDb().doc(SUMMARY_STRUCTURE_DOC).delete();
}

// Estructura del resumen (panel administrativo): qué secciones tiene cada tema y qué se le pide a la IA.
// Reglas puras, sin Firebase, para poder probarlas solas y usarlas también en el formulario del panel.
// Cada tema conserva siempre su título y su frase de respaldo: eso no se configura.

export const MAX_SECTIONS = 5;
export const MAX_SECTION_NAME = 60;
export const MAX_SECTION_DESCRIPTION = 300;
export const MAX_SECTION_ITEMS = 10;
export const MAX_EXTRA_INSTRUCTIONS = 1000;

export const DEFAULT_SECTION_NAME = "Ideas clave";

export type SummarySection = {
  id: string; // nombre del campo en la respuesta de la IA; el administrador no lo ve
  name: string; // título con el que el estudiante ve la sección
  description: string; // qué debe contener, tal como se le pide a la IA
  maxItems: number;
};

export type SummaryStructure = { sections: SummarySection[]; extraInstructions: string };

// Sin configuración guardada rige esta: reproduce el resumen de la HU10
export const DEFAULT_STRUCTURE: SummaryStructure = {
  sections: [
    {
      id: "keyIdeas",
      name: DEFAULT_SECTION_NAME,
      description: "Lo importante para repasar: definiciones, pasos, ejemplos y advertencias.",
      maxItems: 6,
    },
  ],
  extraInstructions: "",
};

// Mensajes que ve el administrador en el formulario
export const STRUCTURE_MESSAGES = {
  nameRequired: "Ponle un nombre a la sección.",
  nameTooLong: `El nombre puede tener hasta ${MAX_SECTION_NAME} caracteres.`,
  nameRepeated: "Ya hay otra sección con ese nombre. Usa un nombre distinto.",
  descriptionRequired: "Describe qué debe contener la sección.",
  descriptionTooLong: `La descripción puede tener hasta ${MAX_SECTION_DESCRIPTION} caracteres.`,
  maxItems: `Escribe un número entero entre 1 y ${MAX_SECTION_ITEMS}.`,
  // Dice el máximo y cuánto sobra: así se sabe cuánto recortar
  extraTooLong: (length: number) => {
    const extra = length - MAX_EXTRA_INSTRUCTIONS;
    return `Las instrucciones pueden tener hasta ${MAX_EXTRA_INSTRUCTIONS} caracteres. ${extra === 1 ? "Te sobra 1." : `Te sobran ${extra}.`}`;
  },
  sectionCount: `El resumen necesita entre 1 y ${MAX_SECTIONS} secciones.`,
  invalid: "No pudimos leer la estructura. Recarga la página e inténtalo de nuevo.",
} as const;

export type ParseStructureResult =
  | { ok: true; structure: SummaryStructure }
  | { ok: false; fieldErrors: Record<string, string>; formError?: string };

// Los identificadores son nombres de campo en el JSON de la IA: letras y números, y nunca los dos campos fijos
const ID_PATTERN = /^[A-Za-z][A-Za-z0-9]{0,23}$/;
const RESERVED_IDS = new Set(["title", "evidence", "topics", "sections"]);

// Para comparar nombres sin distinguir mayúsculas ni tildes
const nameKey = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const invalid = (): ParseStructureResult => ({ ok: false, fieldErrors: {}, formError: STRUCTURE_MESSAGES.invalid });

// Revisa una estructura que llega del formulario o de la base de datos. Los errores de cada campo se
// devuelven con su ruta («sections.0.name») para mostrarlos junto al campo.
export function parseStructure(raw: unknown): ParseStructureResult {
  if (typeof raw !== "object" || raw === null) return invalid();
  const { sections: rawSections, extraInstructions: rawExtra } = raw as Record<string, unknown>;

  if (!Array.isArray(rawSections)) return invalid();
  // Las instrucciones pueden faltar (no hay), pero si vienen tienen que ser texto
  if (rawExtra !== undefined && rawExtra !== null && typeof rawExtra !== "string") return invalid();
  if (rawSections.length < 1 || rawSections.length > MAX_SECTIONS) {
    return { ok: false, fieldErrors: {}, formError: STRUCTURE_MESSAGES.sectionCount };
  }

  const fieldErrors: Record<string, string> = {};
  const sections: SummarySection[] = [];
  const ids = new Set<string>();
  const names = new Set<string>();

  for (const [i, item] of rawSections.entries()) {
    if (typeof item !== "object" || item === null) return invalid();
    const { id, name: rawName, description: rawDescription, maxItems: rawMax } = item as Record<string, unknown>;

    if (typeof id !== "string" || !ID_PATTERN.test(id) || RESERVED_IDS.has(id) || ids.has(id)) return invalid();
    ids.add(id);

    const name = typeof rawName === "string" ? rawName.replace(/\s+/g, " ").trim() : "";
    if (!name) fieldErrors[`sections.${i}.name`] = STRUCTURE_MESSAGES.nameRequired;
    else if (name.length > MAX_SECTION_NAME) fieldErrors[`sections.${i}.name`] = STRUCTURE_MESSAGES.nameTooLong;
    else if (names.has(nameKey(name))) fieldErrors[`sections.${i}.name`] = STRUCTURE_MESSAGES.nameRepeated;
    else names.add(nameKey(name));

    const description = typeof rawDescription === "string" ? rawDescription.replace(/\s+/g, " ").trim() : "";
    if (!description) fieldErrors[`sections.${i}.description`] = STRUCTURE_MESSAGES.descriptionRequired;
    else if (description.length > MAX_SECTION_DESCRIPTION) {
      fieldErrors[`sections.${i}.description`] = STRUCTURE_MESSAGES.descriptionTooLong;
    }

    // Del formulario llega como texto; de la base de datos, como número
    const maxItems = typeof rawMax === "string" && /^\d{1,3}$/.test(rawMax.trim()) ? Number(rawMax) : rawMax;
    const validMax =
      typeof maxItems === "number" && Number.isInteger(maxItems) && maxItems >= 1 && maxItems <= MAX_SECTION_ITEMS;
    if (!validMax) fieldErrors[`sections.${i}.maxItems`] = STRUCTURE_MESSAGES.maxItems;

    sections.push({ id, name, description, maxItems: validMax ? maxItems : 1 });
  }

  // Las instrucciones conservan sus saltos de línea
  const extraInstructions = typeof rawExtra === "string" ? rawExtra.trim() : "";
  if (extraInstructions.length > MAX_EXTRA_INSTRUCTIONS) {
    fieldErrors.extraInstructions = STRUCTURE_MESSAGES.extraTooLong(extraInstructions.length);
  }

  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
  return { ok: true, structure: { sections, extraInstructions } };
}

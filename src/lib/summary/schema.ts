import { z } from "zod";
import { DEFAULT_SECTION_NAME, MAX_SECTION_ITEMS, MAX_SECTION_NAME, MAX_SECTIONS } from "./structure.ts";

// HU10: el resumen de una clase es una lista de temas. Cada tema tiene su título, la frase de la clase
// que lo respalda y una o más secciones de ideas (las define el administrador en «Estructura del resumen»).
export const MAX_TOPICS = 10;

// Límite de los resúmenes guardados antes de que la estructura fuera configurable
const LEGACY_MAX_KEY_IDEAS = 6;

const text = (max: number) => z.string().trim().min(1).max(max);

export const topicTitleSchema = text(200);
// `evidence` es la frase de la clase que muestra que el tema sí se dictó (escenario 2).
// Se guarda y se muestra para que el estudiante pueda comprobarlo.
export const topicEvidenceSchema = text(800);
export const topicItemSchema = text(500);

// Cada resumen guarda el nombre de sus secciones: se muestra con ellos aunque la estructura cambie después
const sectionSchema = z.object({
  name: text(MAX_SECTION_NAME),
  items: z.array(topicItemSchema).min(1).max(MAX_SECTION_ITEMS),
});

const currentTopicSchema = z.object({
  title: topicTitleSchema,
  evidence: topicEvidenceSchema,
  sections: z.array(sectionSchema).min(1).max(MAX_SECTIONS),
});

// Resúmenes anteriores: una sola lista `keyIdeas`. Se leen como una sección «Ideas clave»; no se reescriben.
const legacyTopicSchema = z
  .object({
    title: topicTitleSchema,
    keyIdeas: z.array(topicItemSchema).min(1).max(LEGACY_MAX_KEY_IDEAS),
    evidence: topicEvidenceSchema,
  })
  .transform(({ title, evidence, keyIdeas }) => ({
    title,
    evidence,
    sections: [{ name: DEFAULT_SECTION_NAME, items: keyIdeas }],
  }));

export const topicSchema = z.union([currentTopicSchema, legacyTopicSchema]);

export const summarySchema = z.object({
  topics: z.array(topicSchema).min(1).max(MAX_TOPICS),
});

export type Summary = z.output<typeof summarySchema>;
export type SummaryTopic = Summary["topics"][number];

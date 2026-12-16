import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_STRUCTURE, MAX_EXTRA_INSTRUCTIONS, MAX_SECTIONS, parseStructure } from "./structure.ts";
import { summarySchema } from "./schema.ts";

const section = (over: Record<string, unknown> = {}) => ({
  id: "examples",
  name: "Ejemplos",
  description: "Casos concretos que dio el docente.",
  maxItems: "3",
  ...over,
});

test("la estructura por defecto reproduce el resumen actual: «Ideas clave», máximo 6", () => {
  assert.deepEqual(
    DEFAULT_STRUCTURE.sections.map((s) => [s.id, s.name, s.maxItems]),
    [["keyIdeas", "Ideas clave", 6]],
  );
  assert.equal(DEFAULT_STRUCTURE.extraInstructions, "");
  assert.equal(parseStructure(DEFAULT_STRUCTURE).ok, true);
});

test("parseStructure: acepta secciones en el orden recibido y limpia los textos", () => {
  const result = parseStructure({
    sections: [section({ name: "  Ejemplos   del docente " }), section({ id: "keyIdeas", name: "Ideas clave", maxItems: 6 })],
    extraInstructions: "  Usa un tono cercano.\nSin tecnicismos.  ",
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.structure.sections.map((s) => s.name), ["Ejemplos del docente", "Ideas clave"]);
  assert.deepEqual(result.structure.sections.map((s) => s.maxItems), [3, 6]);
  assert.equal(result.structure.extraInstructions, "Usa un tono cercano.\nSin tecnicismos.");
});

test("parseStructure: señala el campo exacto que está mal", () => {
  const result = parseStructure({
    sections: [
      section({ name: " " }),
      section({ id: "b", name: "Tareas", description: "" }),
      section({ id: "c", name: "Fechas", maxItems: "0" }),
      section({ id: "d", name: "Otra", maxItems: "2.5" }),
      section({ id: "e", name: "x".repeat(61) }),
    ],
    extraInstructions: "x".repeat(MAX_EXTRA_INSTRUCTIONS + 1),
  });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.deepEqual(Object.keys(result.fieldErrors).sort(), [
    "extraInstructions",
    "sections.0.name",
    "sections.1.description",
    "sections.2.maxItems",
    "sections.3.maxItems",
    "sections.4.name",
  ]);
});

test("parseStructure: unas instrucciones demasiado largas dicen el máximo y cuántos caracteres sobran (HU24, escenario 4)", () => {
  const result = parseStructure({ sections: [section()], extraInstructions: "x".repeat(MAX_EXTRA_INSTRUCTIONS + 37) });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.fieldErrors.extraInstructions, new RegExp(`hasta ${MAX_EXTRA_INSTRUCTIONS} caracteres`));
  assert.match(result.fieldErrors.extraInstructions, /Te sobran 37\./);

  const one = parseStructure({ sections: [section()], extraInstructions: "x".repeat(MAX_EXTRA_INSTRUCTIONS + 1) });
  if (!one.ok) assert.match(one.fieldErrors.extraInstructions, /Te sobra 1\./);

  // Justo en el máximo sí se guarda
  assert.equal(parseStructure({ sections: [section()], extraInstructions: "x".repeat(MAX_EXTRA_INSTRUCTIONS) }).ok, true);
});

test("parseStructure: unas instrucciones que no son texto no se guardan como vacías", () => {
  for (const extraInstructions of [123, { a: 1 }, ["x"], true]) {
    const result = parseStructure({ sections: [section()], extraInstructions });
    assert.equal(result.ok, false, String(extraInstructions));
    if (!result.ok) assert.ok(result.formError);
  }
  // Sin el campo (documento guardado sin instrucciones) sí es válido: no hay instrucciones
  const missing = parseStructure({ sections: [section()] });
  assert.equal(missing.ok, true);
  if (missing.ok) assert.equal(missing.structure.extraInstructions, "");
});

test("parseStructure: dos secciones no pueden llamarse igual (sin distinguir mayúsculas ni tildes)", () => {
  const result = parseStructure({
    sections: [section({ name: "Evaluación" }), section({ id: "b", name: "EVALUACION" })],
    extraInstructions: "",
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.deepEqual(Object.keys(result.fieldErrors), ["sections.1.name"]);
});

test("parseStructure: exige entre 1 y el máximo de secciones", () => {
  const none = parseStructure({ sections: [], extraInstructions: "" });
  assert.equal(none.ok, false);
  if (!none.ok) assert.ok(none.formError);

  const many = parseStructure({
    sections: Array.from({ length: MAX_SECTIONS + 1 }, (_, i) => section({ id: `s${i}`, name: `Sección ${i}` })),
    extraInstructions: "",
  });
  assert.equal(many.ok, false);
  if (!many.ok) assert.ok(many.formError);
});

test("parseStructure: rechaza identificadores repetidos, reservados o con formato raro, y datos que no son una estructura", () => {
  for (const sections of [
    [section(), section({ name: "Otra" })],
    [section({ id: "title" })],
    [section({ id: "evidence" })],
    [section({ id: "con espacio" })],
    [section({ id: "__proto__" })],
    "no es una lista",
  ]) {
    const result = parseStructure({ sections, extraInstructions: "" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.formError);
  }
  assert.equal(parseStructure(null).ok, false);
  assert.equal(parseStructure(undefined).ok, false);
});

test("un resumen guardado antes del cambio (keyIdeas) se sigue leyendo, como «Ideas clave»", () => {
  const legacy = { topics: [{ title: "Claves", keyIdeas: ["Una idea", "Otra idea"], evidence: "Una clave foránea referencia otra tabla" }] };
  const parsed = summarySchema.safeParse(legacy);
  assert.equal(parsed.success, true);
  if (!parsed.success) return;
  assert.deepEqual(parsed.data.topics[0], {
    title: "Claves",
    evidence: "Una clave foránea referencia otra tabla",
    sections: [{ name: "Ideas clave", items: ["Una idea", "Otra idea"] }],
  });
});

test("un resumen nuevo se lee con los nombres de sección con los que se generó", () => {
  const current = {
    topics: [
      {
        title: "Claves",
        evidence: "Una clave foránea referencia otra tabla",
        sections: [{ name: "Ejemplos", items: ["Tabla de pedidos"] }],
      },
    ],
  };
  assert.deepEqual(summarySchema.parse(current), current);
  // Sin ninguna idea no es un resumen válido
  const empty = { topics: [{ ...current.topics[0], sections: [] }] };
  assert.equal(summarySchema.safeParse(empty).success, false);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { COURSE_CREATE_MESSAGES, normalizeNewCourse } from "./create.ts";
import { COURSE_NAME_MAX_LENGTH } from "./edit.ts";
import { courseSchema } from "./schema.ts";

test("crea el curso solo con el nombre, sin unidades", () => {
  const result = normalizeNewCourse({ name: "Desarrollo Web" });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.course, { name: "Desarrollo Web", units: [] });
  // Lo que devuelve se puede leer con el esquema que usan la lista y el detalle (HU07)
  assert.equal(courseSchema.safeParse(result.course).success, true);
});

test("recorta los espacios sobrantes del nombre", () => {
  const result = normalizeNewCourse({ name: "  Desarrollo Web  " });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.course.name, "Desarrollo Web");
});

test("acepta un nombre de exactamente el límite de caracteres", () => {
  const result = normalizeNewCourse({ name: "x".repeat(COURSE_NAME_MAX_LENGTH) });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.course.name.length, COURSE_NAME_MAX_LENGTH);
});

test("rechaza un nombre vacío o de solo espacios con el mensaje exacto del criterio", () => {
  for (const name of ["", "   "]) {
    const result = normalizeNewCourse({ name });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.message, COURSE_CREATE_MESSAGES.nameRequired);
  }
  assert.equal(COURSE_CREATE_MESSAGES.nameRequired, "Ingresa el nombre del curso.");
});

test("rechaza un nombre demasiado largo, con el mismo límite que la edición", () => {
  const result = normalizeNewCourse({ name: "x".repeat(COURSE_NAME_MAX_LENGTH + 1) });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.message, COURSE_CREATE_MESSAGES.nameTooLong);
});

test("rechaza un envío sin nombre o con un nombre que no es texto", () => {
  const badInputs = [null, undefined, "texto", 5, [], {}, { name: "" }, { name: null }, { name: 3 }, { otro: "Curso" }];
  for (const bad of badInputs) {
    const result = normalizeNewCourse(bad);
    assert.equal(result.ok, false, JSON.stringify(bad));
    if (!result.ok) assert.equal(result.message, COURSE_CREATE_MESSAGES.nameRequired, JSON.stringify(bad));
  }
});

test("ignora unidades y otros campos que mande el navegador: el curso nace sin unidades", () => {
  const result = normalizeNewCourse({
    name: "Curso",
    units: [{ title: "U", sessions: [{ title: "S" }] }],
    createdAt: "2020-01-01",
    sourceFile: "silabo.pdf",
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(Object.keys(result.course).sort(), ["name", "units"]);
  assert.deepEqual(result.course.units, []);
});

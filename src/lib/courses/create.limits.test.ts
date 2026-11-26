import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeNewCourse, COURSE_CREATE_MESSAGES } from "./create.ts";
import { courseSchema } from "./schema.ts";

// HU28: límites de la validación del alta manual. Fija el límite literal del nombre (README y casos de
// prueba dicen 120) y que de todo lo que mande el formulario solo se copie el nombre.

const REQUIRED = "Ingresa el nombre del curso.";
const TOO_LONG = "El nombre puede tener hasta 120 caracteres";
type R = { ok: true; course: { name: string; units: unknown[] } } | { ok: false; message: string };

function expectFail(input: unknown, message: string, label: string) {
  const r = normalizeNewCourse(input) as R;
  assert.equal(r.ok, false, label);
  assert.equal(r.message, message, `${label}: mensaje`);
  assert.ok(!("course" in r), `${label}: sin curso`);
}

function expectOk(input: unknown, name: string, label: string) {
  const r = normalizeNewCourse(input) as R;
  assert.equal(r.ok, true, label);
  assert.deepEqual(r.course, { name, units: [] }, label);
  assert.deepEqual(Object.keys(r.course).sort(), ["name", "units"], `${label}: claves`);
  assert.equal(courseSchema.safeParse(r.course).success, true, `${label}: legible por courseSchema`);
}

test("S6: vacío, espacios, ausente o tipo incorrecto devuelven el mensaje exacto y ningún curso", () => {
  const inputs: unknown[] = [
    null,
    undefined,
    "texto",
    0,
    true,
    [],
    {},
    { name: "" },
    { name: "   " },
    { name: "\n\t " },
    { name: null },
    { name: 7 },
    { name: ["a"] },
    { nombre: "Curso" },
    { name: new File(["x"], "a.txt") },
  ];
  inputs.forEach((input, i) => expectFail(input, REQUIRED, `#${i}`));
  assert.equal(COURSE_CREATE_MESSAGES.nameRequired, REQUIRED);
});

test("límite literal 120: 119 y 120 aceptan; 121, 122, 240 y 1000 rechazan", () => {
  expectOk({ name: "x".repeat(119) }, "x".repeat(119), "119");
  expectOk({ name: "x".repeat(120) }, "x".repeat(120), "120");
  for (const n of [121, 122, 240, 1000]) expectFail({ name: "x".repeat(n) }, TOO_LONG, String(n));
  assert.equal(COURSE_CREATE_MESSAGES.nameTooLong, TOO_LONG);
});

test("el recorte va antes del límite y el límite cuenta unidades UTF-16, igual que maxlength", () => {
  expectOk({ name: "  " + "y".repeat(120) + "  " }, "y".repeat(120), "120 con espacios");
  expectFail({ name: " " + "y".repeat(121) + " " }, TOO_LONG, "121 con espacios");
  expectOk({ name: "ñ".repeat(120) }, "ñ".repeat(120), "ñ×120");
  expectFail({ name: "ñ".repeat(121) }, TOO_LONG, "ñ×121");
  expectFail({ name: "😀".repeat(61) }, TOO_LONG, "emoji×61 = 122 unidades");
});

test("solo se copia el nombre: uid, units, createdAt, sourceFile, id y owner del formulario se ignoran", () => {
  const fd = new FormData();
  fd.append("name", "Curso manual");
  fd.append("uid", "cuenta-de-otro");
  fd.append("units", JSON.stringify([{ number: 1, title: "U", sessions: [{ number: 1, title: "S" }] }]));
  fd.append("createdAt", "2020-01-01T00:00:00Z");
  fd.append("sourceFile", "silabo.pdf");
  fd.append("id", "elegido-por-el-cliente");
  fd.append("owner", "otro");
  expectOk(Object.fromEntries(fd), "Curso manual", "formData");

  const fd2 = new FormData();
  fd2.append("name", new File(["x"], "evil.txt"));
  expectFail(Object.fromEntries(fd2), REQUIRED, "File como name");
});

test("__proto__ y constructor en el envío no contaminan prototipos", () => {
  const input = Object.fromEntries([
    ["__proto__", "x"],
    ["constructor", "y"],
    ["name", "Curso"],
    ["units", []],
  ]);
  expectOk(input, "Curso", "claves de prototipo");
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal(Object.getPrototypeOf((normalizeNewCourse(input) as Extract<R, { ok: true }>).course), Object.prototype);
});

test("S5: el documento guardado {name, units: [], createdAt} lo lee courseSchema", () => {
  assert.deepEqual(courseSchema.parse({ name: "Curso", units: [], createdAt: { _seconds: 1, _nanoseconds: 0 } }), {
    name: "Curso",
    units: [],
  });
});

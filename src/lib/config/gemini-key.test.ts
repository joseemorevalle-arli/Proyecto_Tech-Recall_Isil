import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import {
  GEMINI_KEY_CONTEXT,
  GEMINI_KEY_MESSAGES,
  maskGeminiKey,
  resolveGeminiKey,
  validateGeminiKey,
} from "./gemini-key.ts";
import { sealSecret } from "./secret-box.ts";

// Claves de mentira: ninguna sale de un archivo de entorno
const encryptionKey = randomBytes(32);
const STORED_KEY = "clave-guardada-de-prueba-0123456789-WXYZ";
const ENV_KEY = "clave-del-servidor-de-prueba-0123456789";
const storedDoc = () => sealSecret(STORED_KEY, encryptionKey, GEMINI_KEY_CONTEXT);

test("la clave se guarda sin los espacios de alrededor", () => {
  assert.deepEqual(validateGeminiKey(`  ${STORED_KEY}\n`), { ok: true, key: STORED_KEY });
});

test("una clave vacía se rechaza con el mensaje de campo obligatorio", () => {
  for (const empty of ["", "   ", null, undefined]) {
    assert.deepEqual(validateGeminiKey(empty), { ok: false, message: GEMINI_KEY_MESSAGES.required });
  }
});

test("una clave demasiado corta, demasiado larga o con espacios en medio se rechaza", () => {
  for (const invalid of ["corta", "a".repeat(201), "clave con espacios en medio 0123456789", "clave\tcon\ttabulador-0123456789", 12345]) {
    assert.deepEqual(validateGeminiKey(invalid), { ok: false, message: GEMINI_KEY_MESSAGES.invalid });
  }
});

test("al mostrarla solo se ven los últimos 4 caracteres", () => {
  const masked = maskGeminiKey(STORED_KEY);
  assert.equal(masked, "••••••••WXYZ");
  assert.ok(!masked.includes(STORED_KEY.slice(0, -4)), "el resto de la clave no aparece");
});

test("de una clave corta no se muestra ningún carácter (4 caracteres serían la clave entera o casi)", () => {
  for (const short of ["", "abcd", "abcdefgh", "0123456789A"]) {
    assert.equal(maskGeminiKey(short), "••••••••");
  }
  assert.equal(maskGeminiKey("0123456789AB"), "••••••••89AB", "desde 12 caracteres sí se muestran los últimos 4");
});

test("con una clave guardada y legible se usa la guardada", async () => {
  const result = await resolveGeminiKey({ readStored: async () => storedDoc(), encryptionKey, envKey: ENV_KEY });
  assert.deepEqual(result, { key: STORED_KEY, source: "stored", storedUnreadable: false });
});

test("sin clave guardada se usa la del servidor, como antes de este cambio", async () => {
  for (const nothing of [null, undefined]) {
    const result = await resolveGeminiKey({ readStored: async () => nothing, encryptionKey, envKey: ENV_KEY });
    assert.deepEqual(result, { key: ENV_KEY, source: "env", storedUnreadable: false });
  }
});

test("sin clave guardada y sin clave del servidor no hay clave", async () => {
  for (const envKey of [undefined, ""]) {
    const result = await resolveGeminiKey({ readStored: async () => null, encryptionKey, envKey });
    assert.deepEqual(result, { key: null, source: "none", storedUnreadable: false });
  }
});

test("la clave del servidor se usa tal cual está en la variable, como antes de este cambio", async () => {
  // Antes se le pasaba a Gemini el valor de GEMINI_API_KEY sin tocarlo: eso no cambia
  for (const envKey of ["  clave-con-espacios-alrededor  ", "   "]) {
    const result = await resolveGeminiKey({ readStored: async () => null, encryptionKey, envKey });
    assert.deepEqual(result, { key: envKey, source: "env", storedUnreadable: false });
  }
});

test("si la clave guardada no se puede leer se usa la del servidor y se avisa", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  // Cifrada con otra clave de cifrado: es lo que pasa si alguien cambia CONFIG_ENCRYPTION_KEY
  const foreign = sealSecret(STORED_KEY, randomBytes(32), GEMINI_KEY_CONTEXT);
  const result = await resolveGeminiKey({ readStored: async () => foreign, encryptionKey, envKey: ENV_KEY });
  assert.deepEqual(result, { key: ENV_KEY, source: "env", storedUnreadable: true });

  // Queda en los registros del servidor (no solo en el panel) y sin ninguna clave en el texto
  assert.equal(logged.mock.callCount(), 1, "se registra una vez");
  const text = JSON.stringify(logged.mock.calls[0].arguments);
  assert.match(text, /no se puede leer/);
  assert.ok(!text.includes(STORED_KEY) && !text.includes(ENV_KEY), "el registro no trae ninguna clave");
});

test("con una clave guardada legible, o sin clave guardada, no se registra ningún error", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  await resolveGeminiKey({ readStored: async () => storedDoc(), encryptionKey, envKey: ENV_KEY });
  await resolveGeminiKey({ readStored: async () => null, encryptionKey, envKey: ENV_KEY });
  assert.equal(logged.mock.callCount(), 0);
});

test("si falta la clave de cifrado la guardada no se puede leer: se usa la del servidor y se avisa", async () => {
  const result = await resolveGeminiKey({ readStored: async () => storedDoc(), encryptionKey: null, envKey: ENV_KEY });
  assert.deepEqual(result, { key: ENV_KEY, source: "env", storedUnreadable: true });
});

test("si falla la lectura de la base de datos se usa la del servidor y se avisa", async () => {
  const result = await resolveGeminiKey({
    readStored: async () => {
      throw new Error("sin conexión");
    },
    encryptionKey,
    envKey: ENV_KEY,
  });
  assert.deepEqual(result, { key: ENV_KEY, source: "env", storedUnreadable: true });
});

// Barreras que no se pueden probar con una función pura: leen los archivos como texto.
const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

test("las reglas de Firestore cierran config/ a todo cliente", () => {
  assert.match(read("firestore.rules"), /match \/config\/\{document\}\s*\{\s*allow read, write: if false;/);
});

test("cada acción del panel administrativo comprueba el rol de administrador", () => {
  // El layout no se vuelve a ejecutar al enviar un formulario: cada Server Action tiene que llamar a requireAdmin()
  const actionFiles = walk(join(root, "src/app/administracion")).filter(
    (f) => /\.tsx?$/.test(f) && /^\s*["']use server["']/.test(readFileSync(f, "utf8")),
  );
  const names = actionFiles.map((f) => relative(root, f).replaceAll("\\", "/"));
  assert.ok(names.includes("src/app/administracion/clave-gemini/actions.ts"), "la pantalla de la clave tiene acciones");

  for (const file of actionFiles) {
    const source = readFileSync(file, "utf8");
    const exported = source.match(/export async function \w+/g) ?? [];
    const guarded = source.match(/await requireAdmin\(\)/g) ?? [];
    assert.ok(exported.length > 0, `${relative(root, file)} exporta acciones`);
    assert.equal(guarded.length, exported.length, `${relative(root, file)}: cada acción debe llamar a requireAdmin()`);
  }
});

test("solo el almacén de la clave lee GEMINI_API_KEY: las tres generaciones pasan por él", () => {
  const sourceFiles = walk(join(root, "src")).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.ts$/.test(f));
  assert.ok(sourceFiles.length > 50, "la búsqueda sí recorre el código de la app");

  const reading = sourceFiles
    // También la forma process.env["GEMINI_API_KEY"]
    .filter((f) => /process\.env\s*(\.|\[\s*["'`])GEMINI_API_KEY/.test(readFileSync(f, "utf8")))
    .map((f) => relative(root, f).replaceAll("\\", "/"));
  assert.deepEqual(reading, ["src/lib/config/gemini-key-store.ts"]);

  const generators = [
    "src/app/(private)/cargar-silabo/actions.ts",
    "src/app/(private)/cursos/[courseId]/clases/[classId]/summary-actions.ts",
    "src/app/(private)/cursos/[courseId]/clases/[classId]/cuestionario/actions.ts",
  ];
  for (const file of generators) {
    assert.match(read(file), /await getGeminiApiKey\(\)/, `${file} debe pedir la clave al almacén`);
  }
});

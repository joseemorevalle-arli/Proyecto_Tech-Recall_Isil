import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Pruebas de las barreras de seguridad de la HU21 que no se pueden probar con una función pura.
// Leen los archivos como texto: si alguien quita una barrera sin querer, la prueba falla.
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

test("HU21: el layout y la página del panel exigen requireAdmin() (el layout no se ejecuta al navegar)", () => {
  assert.match(read("src/app/administracion/layout.tsx"), /await requireAdmin\(\)/);
  assert.match(read("src/app/administracion/page.tsx"), /await requireAdmin\(\)/);
});

test("HU21: las reglas de Firestore cierran admins/{uid} a todo cliente", () => {
  const rules = read("firestore.rules");
  assert.match(rules, /match \/admins\/\{uid\}\s*\{\s*allow read, write: if false;/);
});

test("HU21: el middleware revisa la cookie en /administracion y sus rutas anidadas", () => {
  assert.ok(read("src/middleware.ts").includes('"/administracion/:path*"'));
});

test("HU21: ninguna Server Action ni ruta de src/ escribe en admins/ (solo los scripts locales)", () => {
  // La única referencia a la colección en código de la app es la lectura de admin.ts (ADMIN_COLLECTION)
  const writers = ["src/app", "src/lib"]
    .map((dir) => spawnSync("grep", ["-rln", "--include=*.ts", "--include=*.tsx", "ADMIN_COLLECTION\\|collection(\"admins\")\\|admins/", dir], { cwd: process.cwd(), encoding: "utf8" }).stdout)
    .join("")
    .split("\n")
    .filter((f) => f && !f.endsWith(".test.ts") && f !== "src/lib/auth/admin-role.ts" && f !== "src/lib/auth/admin.ts");
  assert.deepEqual(writers, [], `archivos inesperados tocan admins/: ${writers.join(", ")}`);
});

// make-admin se ejecuta desde una carpeta vacía (sin .env.local) y solo con casos que se detienen
// antes de conectar a Firebase: nunca escribe nada, ni en el emulador ni en un proyecto real.
function runMakeAdmin(env: Record<string, string>) {
  // Entorno mínimo y explícito: no hereda variables de Firebase de quien corre las pruebas
  const cleanEnv = env as NodeJS.ProcessEnv;
  const dir = mkdtempSync(join(tmpdir(), "make-admin-"));
  try {
    return spawnSync(process.execPath, [join(process.cwd(), "scripts/make-admin.mjs"), "alguien@mail.isil.pe"], {
      cwd: dir,
      env: cleanEnv,
      encoding: "utf8",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("HU21 E6: make-admin se detiene si solo hay UNA variable de emulador (no mezcla emulador con proyecto real)", () => {
  const realCreds = { FIREBASE_PROJECT_ID: "proyecto-real", FIREBASE_CLIENT_EMAIL: "x@proyecto-real.iam.gserviceaccount.com", FIREBASE_PRIVATE_KEY: "no-es-una-clave" };
  for (const only of ["FIREBASE_AUTH_EMULATOR_HOST", "FIRESTORE_EMULATOR_HOST"]) {
    const result = runMakeAdmin({ ...realCreds, [only]: "127.0.0.1:9" });
    assert.equal(result.status, 1, `${only}: debe terminar con código 1`);
    assert.match(result.stderr, /las dos variables de emuladores/i);
    assert.doesNotMatch(result.stdout, /Destino/, "no llega a elegir destino");
    assert.ok(!(result.stdout + result.stderr).includes("no-es-una-clave"), "no imprime secretos");
  }
});

test("HU21 E6: make-admin sin emuladores ni credenciales se detiene con un mensaje claro", () => {
  const result = runMakeAdmin({});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /No hay emuladores ni credenciales/);
});

test("HU21 E6: make-admin sin correo (o con uno inválido) muestra el uso y termina con código 1", () => {
  const dir = mkdtempSync(join(tmpdir(), "make-admin-"));
  try {
    for (const args of [[], ["sin-arroba"]]) {
      const result = spawnSync(process.execPath, [join(process.cwd(), "scripts/make-admin.mjs"), ...args], { cwd: dir, env: {} as NodeJS.ProcessEnv, encoding: "utf8" });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /Indica el correo de la cuenta/);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

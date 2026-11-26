import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

// Pruebas de las barreras de seguridad de la HU21 que no se pueden probar con una función pura.
// Leen los archivos como texto: si alguien quita una barrera sin querer, la prueba falla.
// La decisión de acceso (login / no encontrada / ok) se prueba con comportamiento en admin-role.test.ts.
const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

// Todos los archivos de una carpeta, sin depender de programas externos (grep no existe en Windows)
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

test("HU21: el layout y CADA página del panel llaman a requireAdmin() (el layout no se ejecuta al navegar)", () => {
  const files = walk(join(root, "src/app/administracion")).filter((f) => /(^|[\\/])(page|layout)\.tsx$/.test(f));
  const names = files.map((f) => relative(root, f).replaceAll("\\", "/")).sort();
  assert.ok(names.includes("src/app/administracion/layout.tsx"), "el panel tiene layout");
  assert.ok(names.includes("src/app/administracion/page.tsx"), "el panel tiene página de inicio");
  for (const file of files) {
    assert.match(readFileSync(file, "utf8"), /await requireAdmin\(\)/, `${relative(root, file)} debe llamar a requireAdmin()`);
  }
});

test("cada Server Action del panel comprueba el rol antes de hacer nada", () => {
  const files = walk(join(root, "src/app/administracion")).filter((f) => /(^|[\\/])actions\.ts$/.test(f));
  assert.ok(files.length >= 2, "la búsqueda sí encuentra las acciones del panel");
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    const actions = source.split(/^export async function /m).slice(1);
    assert.ok(actions.length > 0, `${relative(root, file)} exporta acciones`);
    for (const action of actions) {
      const name = action.slice(0, action.indexOf("("));
      const body = action.slice(action.indexOf("{"));
      // La primera instrucción es la comprobación: nada se lee ni se valida antes
      assert.match(body, /^\{\s*(\/\/[^\n]*\n\s*)*(const \{ uid \} = )?await requireAdmin\(\);/, `${name} debe empezar con requireAdmin()`);
    }
  }
});

test("HU21: las reglas de Firestore cierran admins/{uid} a todo cliente", () => {
  const rules = read("firestore.rules");
  assert.match(rules, /match \/admins\/\{uid\}\s*\{\s*allow read, write: if false;/);
});

test("HU21: el middleware revisa la cookie en /administracion y sus rutas anidadas", () => {
  assert.ok(read("src/middleware.ts").includes('"/administracion/:path*"'));
});

test("HU21: solo admin.ts lee admins/ en la app y nada de src/ escribe ahí", () => {
  const sourceFiles = walk(join(root, "src")).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.ts$/.test(f));
  assert.ok(sourceFiles.length > 50, "la búsqueda sí recorre el código de la app");

  const touching = sourceFiles
    .filter((f) => /ADMIN_COLLECTION|["'`]admins["'`]|admins\//.test(readFileSync(f, "utf8")))
    .map((f) => relative(root, f).replaceAll("\\", "/"))
    .sort();
  // admin-role.ts define la constante; admin.ts es el único que consulta el documento
  assert.deepEqual(touching, ["src/lib/auth/admin-role.ts", "src/lib/auth/admin.ts"]);

  // Y aun en admin.ts solo se lee: ninguna escritura (set, create, update, delete, add) sobre la colección
  assert.doesNotMatch(read("src/lib/auth/admin.ts"), /\.(set|create|update|delete|add)\(/);
});

// make-admin se ejecuta desde una carpeta vacía (sin .env.local) y solo con casos que se detienen
// antes de conectar a Firebase: nunca escribe nada, ni en el emulador ni en un proyecto real.
function runMakeAdmin(env: Record<string, string>, args: string[] = ["alguien@mail.isil.pe"]) {
  const dir = mkdtempSync(join(tmpdir(), "make-admin-"));
  try {
    return spawnSync(process.execPath, [join(root, "scripts/make-admin.mjs"), ...args], {
      cwd: dir,
      // Entorno mínimo y explícito: no hereda variables de Firebase de quien corre las pruebas
      env: env as NodeJS.ProcessEnv,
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
  for (const args of [[], ["sin-arroba"]]) {
    const result = runMakeAdmin({}, args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Indica el correo de la cuenta/);
  }
});

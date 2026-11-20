import { test } from "node:test";
import assert from "node:assert/strict";
import { inspect } from "node:util";
import { ADMIN_COLLECTION, UID_PATTERN, decideAdminAccess, hasAdminRole } from "./admin-role.ts";
import { UID_PATTERN as SCRIPT_UID_PATTERN } from "../../../scripts/admin-target.mjs";

// Lector falso de admins/{uid}: registra qué uids se consultaron. No usa Firestore.
function fakeReader(admins: Set<string>) {
  const calls: string[] = [];
  const reader = async (uid: string) => {
    calls.push(uid);
    return admins.has(uid);
  };
  return { reader, calls };
}

test("HU21 E1: una cuenta con documento en admins/{uid} es administradora", async () => {
  const { reader, calls } = fakeReader(new Set(["uid-admin"]));
  assert.equal(await hasAdminRole("uid-admin", reader), true);
  assert.deepEqual(calls, ["uid-admin"]);
});

test("HU21 E2: una cuenta sin documento en admins/{uid} no es administradora", async () => {
  const { reader } = fakeReader(new Set(["uid-admin"]));
  assert.equal(await hasAdminRole("uid-estudiante", reader), false);
});

test("HU21 E4: el rol se lee en cada llamada, así que quitarlo corta el acceso al instante", async () => {
  const admins = new Set(["uid-admin"]);
  const { reader, calls } = fakeReader(admins);
  assert.equal(await hasAdminRole("uid-admin", reader), true);
  admins.delete("uid-admin"); // otro administrador le quita el rol
  assert.equal(await hasAdminRole("uid-admin", reader), false);
  assert.equal(calls.length, 2, "no se guarda el resultado entre llamadas");
});

test("HU21: si no se puede leer el rol, se niega el acceso (falla cerrado) y el registro no trae datos", async () => {
  const errors: unknown[][] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => void errors.push(args);
  try {
    const reader = async () => {
      throw new Error("detalle interno: permiso denegado en admins/uid-secreto");
    };
    assert.equal(await hasAdminRole("uid-admin", reader), false);
  } finally {
    console.error = original;
  }
  assert.equal(errors.length, 1);
  // inspect() muestra el mensaje y la pila de un Error; JSON.stringify(new Error(...)) devuelve "{}" y no lo detectaría
  const logged = inspect(errors[0], { depth: 5 });
  assert.ok(!logged.includes("uid-secreto"), "el registro no repite el mensaje del error");
  assert.ok(!logged.includes("detalle interno"), "el registro no incluye el texto del error");
  assert.ok(!logged.includes("uid-admin"), "el registro no incluye el uid consultado");
});

test("HU21: un uid vacío o con caracteres de ruta se rechaza sin consultar Firestore", async () => {
  const { reader, calls } = fakeReader(new Set(["", "a/b", "..", "admins/x"]));
  for (const uid of ["", "a/b", "..", "../users/x", "a b", "x".repeat(129)]) {
    assert.equal(await hasAdminRole(uid, reader), false, `uid inválido: ${JSON.stringify(uid)}`);
  }
  assert.deepEqual(calls, []);
});

test("HU21: la colección del rol está separada de users/", () => {
  // Las reglas dejan al dueño escribir en users/{uid}; el rol no puede vivir ahí
  assert.equal(ADMIN_COLLECTION, "admins");
});

// Decisión de acceso al panel: lo que hace requireAdmin() sin depender de redirect() ni notFound()
test("HU21 E3: sin sesión la decisión es 'login' y no se consulta el rol", async () => {
  const { reader, calls } = fakeReader(new Set(["uid-admin"]));
  assert.equal(await decideAdminAccess(null, reader), "login");
  assert.deepEqual(calls, []);
});

test("HU21 E1: con sesión y rol la decisión es 'ok'", async () => {
  const { reader } = fakeReader(new Set(["uid-admin"]));
  assert.equal(await decideAdminAccess({ uid: "uid-admin" }, reader), "ok");
});

test("HU21 E2: con sesión y sin rol la decisión es 'not-found' (igual que una ruta inexistente)", async () => {
  const { reader } = fakeReader(new Set(["uid-admin"]));
  assert.equal(await decideAdminAccess({ uid: "uid-estudiante" }, reader), "not-found");
});

test("HU21: si el rol no se puede leer, la decisión es 'not-found' (falla cerrado)", async () => {
  const original = console.error;
  console.error = () => {};
  try {
    const reader = async () => {
      throw new Error("Firestore caído");
    };
    assert.equal(await decideAdminAccess({ uid: "uid-admin" }, reader), "not-found");
  } finally {
    console.error = original;
  }
});

test("HU21: el patrón de uid de la app y el de make-admin son el mismo", () => {
  // Si divergieran, make-admin podría crear un documento que el panel rechaza (o al revés)
  assert.equal(UID_PATTERN.source, SCRIPT_UID_PATTERN.source);
  assert.equal(UID_PATTERN.flags, SCRIPT_UID_PATTERN.flags);
});

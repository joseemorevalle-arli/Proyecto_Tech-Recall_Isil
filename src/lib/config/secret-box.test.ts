import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { openSecret, parseEncryptionKey, sealSecret } from "./secret-box.ts";

// Clave de cifrado y secreto de mentira: nada de esto sale de un archivo de entorno
const key = randomBytes(32);
const CONTEXT = "config/gemini";
const SECRET = "clave-falsa-de-prueba-0123456789-ABCD";

test("el secreto cifrado no contiene el texto original y se recupera con la misma clave", () => {
  const sealed = sealSecret(SECRET, key, CONTEXT);
  assert.equal(sealed.v, 1);
  assert.ok(!JSON.stringify(sealed).includes(SECRET), "el texto original no aparece en lo que se guarda");
  assert.equal(openSecret(sealed, key, CONTEXT), SECRET);
});

test("cifrar dos veces el mismo secreto da resultados distintos (vector de inicio aleatorio)", () => {
  const first = sealSecret(SECRET, key, CONTEXT);
  const second = sealSecret(SECRET, key, CONTEXT);
  assert.notEqual(first.iv, second.iv);
  assert.notEqual(first.data, second.data);
});

test("con otra clave de cifrado no se puede leer: devuelve null sin lanzar error", () => {
  const sealed = sealSecret(SECRET, key, CONTEXT);
  assert.equal(openSecret(sealed, randomBytes(32), CONTEXT), null);
});

test("un secreto alterado (datos, etiqueta o vector) no se puede leer", () => {
  const sealed = sealSecret(SECRET, key, CONTEXT);
  // Cambia el primer byte de cada parte y la vuelve a codificar
  const flip = (value: string) => {
    const bytes = Buffer.from(value, "base64");
    bytes[0] = bytes[0] ^ 0xff;
    return bytes.toString("base64");
  };
  for (const field of ["data", "tag", "iv"] as const) {
    assert.equal(openSecret({ ...sealed, [field]: flip(sealed[field]) }, key, CONTEXT), null, `alterado: ${field}`);
  }
});

test("un secreto cifrado para otro documento no se puede leer (no se puede copiar de un lugar a otro)", () => {
  const sealed = sealSecret(SECRET, key, CONTEXT);
  assert.equal(openSecret(sealed, key, "config/otro"), null);
});

test("un dato guardado con otra forma devuelve null sin lanzar error", () => {
  const sealed = sealSecret(SECRET, key, CONTEXT);
  const malformed: unknown[] = [
    null,
    undefined,
    "texto",
    42,
    {},
    { ...sealed, v: 2 },
    { ...sealed, iv: 123 },
    { v: 1, iv: sealed.iv, tag: sealed.tag },
    { ...sealed, iv: "" },
    { ...sealed, tag: "AAAA" },
  ];
  for (const value of malformed) {
    assert.equal(openSecret(value, key, CONTEXT), null);
  }
});

test("etiqueta larga, datos truncados, vector corto, clave de 16 bytes o una lista devuelven null", () => {
  const sealed = sealSecret(SECRET, key, CONTEXT);
  const b64 = (bytes: number) => Buffer.alloc(bytes).toString("base64");
  const truncated = Buffer.from(sealed.data, "base64").subarray(1).toString("base64");
  assert.equal(openSecret({ ...sealed, tag: b64(17) }, key, CONTEXT), null);
  assert.equal(openSecret({ ...sealed, data: truncated }, key, CONTEXT), null);
  assert.equal(openSecret({ ...sealed, iv: b64(8) }, key, CONTEXT), null);
  assert.equal(openSecret(sealed, randomBytes(16), CONTEXT), null);
  assert.equal(openSecret([1, 2], key, CONTEXT), null);
});

test("la clave de cifrado tiene que ser de 32 bytes en base64", () => {
  const valid = randomBytes(32).toString("base64");
  assert.equal(parseEncryptionKey(valid)?.length, 32);
  assert.equal(parseEncryptionKey(`  ${valid}\n`)?.length, 32, "se ignoran los espacios alrededor");

  for (const invalid of [undefined, "", "   ", "corta", randomBytes(16).toString("base64"), randomBytes(48).toString("base64"), "no es base64 !!"]) {
    assert.equal(parseEncryptionKey(invalid), null);
  }
});

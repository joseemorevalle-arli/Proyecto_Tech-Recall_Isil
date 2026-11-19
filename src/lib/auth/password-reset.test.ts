import { test } from "node:test";
import assert from "node:assert/strict";
import { PASSWORD_RESET_MESSAGES, passwordResetOutcome } from "./password-reset.ts";

test("HU15 escenario 1: si Firebase envía el enlace, se confirma el envío", () => {
  assert.equal(passwordResetOutcome({ ok: true }), "sent");
});

test("HU15 escenario 2: un correo sin cuenta da la misma confirmación que uno con cuenta", () => {
  assert.equal(passwordResetOutcome({ ok: false, code: "EMAIL_NOT_FOUND" }), "sent");
});

test("HU15: una cuenta deshabilitada tampoco se distingue de una que no existe", () => {
  assert.equal(passwordResetOutcome({ ok: false, code: "USER_DISABLED" }), "sent");
});

test("HU15: demasiados intentos pide esperar unos minutos", () => {
  assert.equal(passwordResetOutcome({ ok: false, code: "TOO_MANY_ATTEMPTS_TRY_LATER" }), "too-many");
});

test("HU15: cualquier otro error de Firebase es un error de envío (no se confirma algo que no pasó)", () => {
  assert.equal(passwordResetOutcome({ ok: false, code: "UNKNOWN" }), "failed");
  assert.equal(passwordResetOutcome({ ok: false, code: "INVALID_CONTINUE_URI" }), "failed");
});

test("HU15: la confirmación no dice si el correo está registrado", () => {
  assert.equal(
    PASSWORD_RESET_MESSAGES.sent,
    "Si el correo tiene una cuenta, te enviamos un enlace para crear una nueva contraseña.",
  );
});

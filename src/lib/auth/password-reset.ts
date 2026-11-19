// HU15: restablecer la contraseña. Código puro (sin Firebase) para poder probarlo.

export const PASSWORD_RESET_MESSAGES = {
  // Escenarios 1 y 2: el mismo mensaje exista o no la cuenta, para no revelar qué correos están registrados
  sent: "Si el correo tiene una cuenta, te enviamos un enlace para crear una nueva contraseña.",
  tooMany: "Hiciste demasiados intentos. Espera unos minutos y vuelve a intentarlo.",
  sendFailed: "No pudimos enviar el enlace. Inténtalo de nuevo en unos minutos.",
} as const;

export type PasswordResetOutcome = "sent" | "too-many" | "failed";

// Respuestas de Firebase que dependen de si la cuenta existe: se tratan como un envío correcto
const SAME_AS_SENT = ["EMAIL_NOT_FOUND", "USER_DISABLED"];

// Qué ve el estudiante según la respuesta de Firebase a accounts:sendOobCode (PASSWORD_RESET)
export function passwordResetOutcome(
  result: { ok: true } | { ok: false; code: string },
): PasswordResetOutcome {
  if (result.ok || SAME_AS_SENT.includes(result.code)) return "sent";
  if (result.code === "TOO_MANY_ATTEMPTS_TRY_LATER") return "too-many";
  return "failed";
}

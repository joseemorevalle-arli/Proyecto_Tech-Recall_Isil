"use server";

import { PASSWORD_RESET_MESSAGES, passwordResetOutcome } from "@/lib/auth/password-reset";
import {
  firstErrors,
  passwordResetSchema,
  type FieldErrors,
  type PasswordResetInput,
} from "@/lib/auth/schemas";
import { sendPasswordResetEmail } from "@/lib/firebase/identity-toolkit";

export type PasswordResetState = {
  email: string;
  fieldErrors?: FieldErrors<PasswordResetInput>;
  formError?: string;
  sent?: boolean;
};

// Adónde vuelve el estudiante después de crear la nueva contraseña (opcional). El dominio tiene que estar
// autorizado en Firebase (Authentication → Configuración → Dominios autorizados), igual que en la HU04.
function continueUrl(): string | undefined {
  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, "");
  return appUrl ? `${appUrl}/iniciar-sesion` : undefined;
}

// HU15: pide a Firebase el correo con el enlace para crear una nueva contraseña
export async function requestPasswordResetAction(
  _prevState: PasswordResetState,
  formData: FormData,
): Promise<PasswordResetState> {
  const rawEmail = String(formData.get("email") ?? "");

  // 1. Validar el formato (sin consultar a Firebase si el correo ya viene mal)
  const parsed = passwordResetSchema.safeParse({ email: rawEmail });
  if (!parsed.success) {
    return { email: rawEmail, fieldErrors: firstErrors(parsed.error) };
  }
  const { email } = parsed.data;

  // 2. Pedir el envío. Exista o no la cuenta, la respuesta es la misma (escenario 2)
  try {
    const result = await sendPasswordResetEmail(email, continueUrl());
    const outcome = passwordResetOutcome(result);
    if (outcome === "too-many") return { email, formError: PASSWORD_RESET_MESSAGES.tooMany };
    if (outcome === "failed") {
      // Solo el código: el correo no se escribe en el registro
      console.error("Firebase no envió el enlace de restablecimiento:", !result.ok ? result.code : "");
      return { email, formError: PASSWORD_RESET_MESSAGES.sendFailed };
    }
  } catch (error) {
    console.error("Error al pedir el restablecimiento:", error instanceof Error ? error.name : "desconocido");
    return { email, formError: PASSWORD_RESET_MESSAGES.sendFailed };
  }

  return { email, sent: true };
}

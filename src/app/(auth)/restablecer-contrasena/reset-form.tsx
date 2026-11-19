"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AlertCircle, MailCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_RESET_MESSAGES } from "@/lib/auth/password-reset";
import {
  firstErrors,
  passwordResetSchema,
  type FieldErrors,
  type PasswordResetInput,
} from "@/lib/auth/schemas";
import { requestPasswordResetAction, type PasswordResetState } from "./actions";

const initialState: PasswordResetState = { email: "" };

export function ResetForm() {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, initialState);
  // El correo es controlado: React 19 reinicia el <form> al terminar la acción y así no se pierde
  const [email, setEmail] = useState("");
  const [clientErrors, setClientErrors] = useState<FieldErrors<PasswordResetInput> | null>(null);

  const errors = clientErrors ?? state.fieldErrors ?? {};

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const result = passwordResetSchema.safeParse({ email });
    if (!result.success) {
      event.preventDefault();
      setClientErrors(firstErrors(result.error));
      return;
    }
    setClientErrors(null);
  }

  // Escenarios 1 y 2: la misma confirmación, exista o no la cuenta
  if (state.sent) {
    return (
      <div className="flex flex-col gap-4">
        <Alert>
          <MailCheck aria-hidden />
          <AlertDescription>
            <p>{PASSWORD_RESET_MESSAGES.sent}</p>
            <p>Revisa tu bandeja de entrada y la carpeta de spam.</p>
          </AlertDescription>
        </Alert>
        <Link
          href="/iniciar-sesion"
          className="text-center text-sm text-primary underline-offset-4 hover:underline"
        >
          Volver a iniciar sesión
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {state.formError && !clientErrors && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription className="text-destructive">{state.formError}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Correo institucional</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
          disabled={pending}
          className="h-10"
        />
        {errors.email && (
          <p id="email-error" className="text-sm text-destructive">
            {errors.email}
          </p>
        )}
      </div>

      <Button type="submit" size="lg" className="h-10 w-full" disabled={pending}>
        {pending ? "Enviando enlace…" : "Enviar enlace"}
      </Button>
    </form>
  );
}

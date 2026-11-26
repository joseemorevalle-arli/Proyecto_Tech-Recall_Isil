"use client";

import { useActionState, useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveGeminiKeyAction, type SaveGeminiKeyState } from "./actions";

const initialState: SaveGeminiKeyState = {};

// Formulario para guardar o cambiar la clave. El campo no se rellena nunca con la clave actual:
// la clave guardada no vuelve al navegador. React 19 vacía el campo al terminar la acción.
export function GeminiKeyForm({ canSave, hasStoredKey }: { canSave: boolean; hasStoredKey: boolean }) {
  const [state, formAction, pending] = useActionState(saveGeminiKeyAction, initialState);
  const inputRef = useRef<HTMLInputElement>(null);

  // Tras un error en el campo, el foco vuelve a él: quien usa teclado o lector de pantalla no lo pierde
  useEffect(() => {
    if (state.fieldError) inputRef.current?.focus();
  }, [state]);

  // El aviso de «guardada» solo vale mientras siga habiendo una clave guardada:
  // si después se quita, este formulario conserva su estado y el aviso sería falso
  const showSaved = state.status === "saved" && hasStoredKey;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {state.formError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription className="text-destructive">{state.formError}</AlertDescription>
        </Alert>
      )}

      {showSaved && (
        <Alert>
          <CheckCircle2 aria-hidden />
          <AlertDescription>Clave guardada. La aplicación ya la usa para las siguientes generaciones.</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="apiKey">Clave de la API de Gemini</Label>
        <Input
          ref={inputRef}
          id="apiKey"
          name="apiKey"
          type="password"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(state.fieldError)}
          aria-describedby={state.fieldError ? "apiKey-error apiKey-help" : "apiKey-help"}
          disabled={pending || !canSave}
          className="h-10 font-mono"
        />
        {state.fieldError && (
          <p id="apiKey-error" role="alert" className="text-sm text-destructive">
            {state.fieldError}
          </p>
        )}
        <p id="apiKey-help" className="text-sm text-muted-foreground">
          Se obtiene en Google AI Studio. Después de guardarla solo se muestran sus últimos 4 caracteres.
        </p>
      </div>

      <div>
        <Button type="submit" size="lg" className="h-10" disabled={pending || !canSave}>
          {pending ? "Guardando…" : "Guardar clave"}
        </Button>
      </div>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { AlertCircle, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { removeGeminiKeyAction, type RemoveGeminiKeyState } from "./actions";

const initialState: RemoveGeminiKeyState = {};

// Quitar la clave guardada cambia con qué clave genera toda la aplicación: primero se pide confirmación.
// Al terminar, la página se actualiza y este botón desaparece (ya no hay clave guardada).
export function RemoveGeminiKeyButton() {
  const [state, formAction, pending] = useActionState(removeGeminiKeyAction, initialState);

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" size="lg" />}>
        <Trash2 aria-hidden />
        Quitar clave guardada
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Quitar la clave guardada?</AlertDialogTitle>
          <AlertDialogDescription>
            La aplicación volverá a usar la clave de las variables de entorno del servidor. Si el servidor no tiene
            una, no se podrán generar cursos, resúmenes ni cuestionarios hasta que guardes otra clave.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {state.formError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden />
            <AlertDescription className="text-destructive">{state.formError}</AlertDescription>
          </Alert>
        )}

        <form action={formAction}>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? "Quitando…" : "Sí, quitar la clave"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

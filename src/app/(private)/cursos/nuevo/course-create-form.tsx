"use client";

import { useActionState, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COURSE_NAME_MAX_LENGTH } from "@/lib/courses/edit";
import { createCourseAction, type CreateCourseState } from "./actions";

const initialState: CreateCourseState = {};

// HU28: alta manual de un curso. Solo pide el nombre; el servidor lo valida otra vez al guardar.
// El botón no se deshabilita con el campo vacío: así el envío sin nombre muestra el mensaje exacto
// del criterio («Ingresa el nombre del curso.») y se comprueba que no se guarda nada.
export function CourseCreateForm() {
  const [state, formAction, pending] = useActionState(createCourseAction, initialState);
  // Campo controlado: no se borra si el servidor responde con un error
  const [name, setName] = useState("");

  return (
    <form action={formAction} noValidate className="flex flex-col gap-6">
      {state.formError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription className="text-destructive">{state.formError}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nombre del curso</Label>
        <Input
          id="name"
          name="name"
          autoComplete="off"
          placeholder="Ej.: Desarrollo Web"
          maxLength={COURSE_NAME_MAX_LENGTH}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={Boolean(state.nameError)}
          aria-describedby={state.nameError ? "name-error" : undefined}
          disabled={pending}
          className="h-10"
        />
        {state.nameError && (
          <p id="name-error" className="text-sm text-destructive">
            {state.nameError}
          </p>
        )}
      </div>

      <Button type="submit" size="lg" className="h-10 w-full" disabled={pending}>
        {pending ? "Creando curso…" : "Crear curso"}
      </Button>
    </form>
  );
}

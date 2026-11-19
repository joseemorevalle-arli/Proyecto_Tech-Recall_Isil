"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { AlertCircle, CircleCheck, CircleX, Copy } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CLASS_MESSAGES,
  CLASS_NAME_MAX_LENGTH,
  classSchema,
  findRegisteredRecording,
  ZOOM_RECORDING_PREFIX,
  type RegisteredRecording,
} from "@/lib/classes/schema";
import { registerClassAction, type RegisterClassState } from "./actions";

const initialState: RegisterClassState = {};

type ClassFormProps = {
  courseId: string;
  // Por defecto registra una clase nueva (HU08). Para editar, la pantalla pasa su propia acción y datos.
  action?: (prev: RegisterClassState, formData: FormData) => Promise<RegisterClassState>;
  classId?: string;
  initialName?: string;
  initialZoomUrl?: string;
  submitLabel?: string;
  pendingLabel?: string;
  // HU12: grabaciones ya registradas en el curso, para avisar en cuanto se pega un enlace repetido
  registeredRecordings?: RegisteredRecording[];
};

export function ClassForm({
  courseId,
  action = registerClassAction,
  classId,
  initialName = "",
  initialZoomUrl = "",
  submitLabel = "Registrar clase",
  pendingLabel = "Registrando clase…",
  registeredRecordings = [],
}: ClassFormProps) {
  const [state, formAction, pending] = useActionState(action, initialState);
  // Campos controlados: se validan con cada tecla y no se borran si el servidor responde con un error
  const [name, setName] = useState(initialName);
  const [zoomUrl, setZoomUrl] = useState(initialZoomUrl);

  // Mismo esquema que usa el servidor, aplicado campo por campo mientras el estudiante escribe
  const nameIsValid = classSchema.shape.name.safeParse(name).success;
  const zoomUrlCheck = classSchema.shape.zoomUrl.safeParse(zoomUrl);
  const zoomUrlIsEmpty = zoomUrl.trim() === "";
  // HU12: el enlace es de una grabación que ya tiene otra clase del curso
  const duplicate = zoomUrlCheck.success
    ? findRegisteredRecording(registeredRecordings, zoomUrl, classId)
    : null;
  // Criterio 3 (HU08): el envío se habilita solo con el nombre escrito y un enlace válido que no esté repetido
  const canSubmit = nameIsValid && zoomUrlCheck.success && !duplicate;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="courseId" value={courseId} />
      {classId && <input type="hidden" name="classId" value={classId} />}

      {state.formError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription className="text-destructive">
            <p>{state.formError}</p>
            {state.duplicateClass && (
              <DuplicateClassLink courseId={courseId} duplicate={state.duplicateClass} />
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nombre de la clase</Label>
        <Input
          id="name"
          name="name"
          autoComplete="off"
          placeholder="Ej.: Sesión 3: Modelo entidad-relación"
          maxLength={CLASS_NAME_MAX_LENGTH}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={Boolean(state.fieldErrors?.name)}
          aria-describedby={state.fieldErrors?.name ? "name-error" : undefined}
          disabled={pending}
          className="h-10"
        />
        {state.fieldErrors?.name && (
          <p id="name-error" className="text-sm text-destructive">
            {state.fieldErrors.name}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="zoomUrl">Enlace de la grabación de Zoom</Label>
        <Input
          id="zoomUrl"
          name="zoomUrl"
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder={`${ZOOM_RECORDING_PREFIX}...`}
          required
          value={zoomUrl}
          onChange={(event) => setZoomUrl(event.target.value)}
          aria-invalid={(!zoomUrlIsEmpty && !zoomUrlCheck.success) || Boolean(duplicate)}
          aria-describedby="zoomUrl-status"
          disabled={pending}
          className="h-10"
        />
        {/* Criterio 2: el mensaje cambia mientras el estudiante escribe y el lector de pantalla lo anuncia */}
        <div id="zoomUrl-status" aria-live="polite">
          {zoomUrlIsEmpty ? (
            <p className="text-xs break-words text-muted-foreground">
              Cópialo desde Zoom. Debe empezar con {ZOOM_RECORDING_PREFIX}
            </p>
          ) : duplicate ? (
            // HU12, escenario 1: se avisa al pegar el enlace y se ofrece abrir la clase existente
            <div className="flex flex-col gap-1 text-sm text-destructive">
              <p className="flex items-center gap-1.5">
                <Copy className="size-4 shrink-0" aria-hidden />
                {CLASS_MESSAGES.duplicate}
              </p>
              <DuplicateClassLink courseId={courseId} duplicate={duplicate} />
            </div>
          ) : zoomUrlCheck.success ? (
            <p className="flex items-center gap-1.5 text-sm text-green-400">
              <CircleCheck className="size-4 shrink-0" aria-hidden />
              Enlace de Zoom válido
            </p>
          ) : (
            <p className="flex items-start gap-1.5 text-sm text-destructive">
              <CircleX className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span className="min-w-0 break-words">
                {zoomUrlCheck.error.issues[0]?.message}
              </span>
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          size="lg"
          className="h-10 w-full"
          disabled={!canSubmit || pending}
          aria-describedby={canSubmit ? undefined : "submit-hint"}
        >
          {pending ? pendingLabel : submitLabel}
        </Button>
        {!canSubmit && (
          <p
            id="submit-hint"
            className="text-center text-xs text-muted-foreground"
          >
            {missingFieldsHint(nameIsValid, zoomUrlCheck.success, Boolean(duplicate))}
          </p>
        )}
      </div>
    </form>
  );
}

// HU12: acceso a la clase que ya tiene esa grabación
function DuplicateClassLink({
  courseId,
  duplicate,
}: {
  courseId: string;
  duplicate: { id: string; name: string };
}) {
  return (
    <Link
      href={`/cursos/${courseId}/clases/${duplicate.id}`}
      className="font-medium break-words underline underline-offset-3"
    >
      Ver la clase «{duplicate.name}»
    </Link>
  );
}

// Explica por qué el botón sigue deshabilitado
function missingFieldsHint(nameIsValid: boolean, zoomUrlIsValid: boolean, isDuplicate: boolean) {
  if (isDuplicate) return "Abre la clase existente o pega el enlace de otra grabación.";
  if (!nameIsValid && !zoomUrlIsValid) {
    return "Escribe el nombre de la clase y pega un enlace válido para continuar.";
  }
  if (!nameIsValid) return "Escribe el nombre de la clase para continuar.";
  return "Pega un enlace válido de la grabación para continuar.";
}

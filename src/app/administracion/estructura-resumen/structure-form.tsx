"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowDown, ArrowUp, CheckCircle2, Plus, RotateCcw, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MAX_EXTRA_INSTRUCTIONS,
  MAX_SECTION_DESCRIPTION,
  MAX_SECTION_ITEMS,
  MAX_SECTION_NAME,
  MAX_SECTIONS,
  type SummaryStructure,
} from "@/lib/summary/structure";
import { resetSummaryStructureAction, saveSummaryStructureAction } from "./actions";

// En el formulario el máximo es texto: así el campo puede quedar vacío mientras se escribe
type SectionDraft = { id: string; name: string; description: string; maxItems: string };

const toDrafts = (structure: SummaryStructure): SectionDraft[] =>
  structure.sections.map((section) => ({ ...section, maxItems: String(section.maxItems) }));

// Identificador interno de una sección nueva (letras y números); el administrador no lo ve
const newSectionId = () => `s${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;

const TEXTAREA_CLASS =
  "w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30";

type Notice = "saved" | "reset" | null;

const FORM_ID = "summary-structure-form";

// Formulario de la estructura: secciones (nombre, contenido, máximo y orden) e instrucciones extra.
// El servidor vuelve a revisar todo al guardar.
export function StructureForm({
  initial,
  defaults,
  canReset,
}: {
  initial: SummaryStructure;
  defaults: SummaryStructure;
  canReset: boolean;
}) {
  const [sections, setSections] = useState<SectionDraft[]>(() => toDrafts(initial));
  const [extraInstructions, setExtraInstructions] = useState(initial.extraInstructions);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const [, saveAction, saving] = useActionState(async () => {
    const result = await saveSummaryStructureAction({ sections, extraInstructions });
    setErrors(result.fieldErrors ?? {});
    setFormError(result.formError ?? null);
    setNotice(result.status === "saved" ? "saved" : null);
    return null;
  }, null);

  const [resetError, resetAction, resetting] = useActionState(async () => {
    const result = await resetSummaryStructureAction();
    if (result.formError) return result.formError;
    // El formulario vuelve a mostrar la estructura por defecto, que es la que rige desde ahora
    setSections(toDrafts(defaults));
    setExtraInstructions(defaults.extraInstructions);
    setErrors({});
    setFormError(null);
    setNotice("reset");
    setResetOpen(false);
    return null;
  }, null);

  const busy = saving || resetting;

  // El campo no corta el texto al llegar al máximo: deja pegarlo completo y dice cuánto sobra.
  // Se cuenta sin los espacios de los bordes, igual que al guardar.
  const extraLength = extraInstructions.trim().length;
  const extraOver = Math.max(0, extraLength - MAX_EXTRA_INSTRUCTIONS);

  // Tras un error, el foco va al primer campo con problema: quien usa teclado o lector de pantalla no lo pierde.
  // Se espera a que termine el guardado: mientras dura, los campos están deshabilitados y no reciben el foco.
  useEffect(() => {
    if (!busy && Object.keys(errors).length > 0) {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [errors, busy]);

  // Cualquier cambio deja sin efecto los avisos: los errores se señalan por posición y el orden pudo cambiar
  function edit(next: SectionDraft[]) {
    setSections(next);
    setErrors({});
    setNotice(null);
  }

  const update = (index: number, patch: Partial<SectionDraft>) =>
    edit(sections.map((section, i) => (i === index ? { ...section, ...patch } : section)));

  function move(index: number, offset: -1 | 1) {
    const next = [...sections];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    edit(next);
  }

  return (
    <div className="flex flex-col gap-6">
      <form id={FORM_ID} ref={formRef} action={saveAction} noValidate className="flex flex-col gap-6">
        {formError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden />
            <AlertDescription className="text-destructive">{formError}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-medium">Secciones de cada tema</h2>
            <p className="text-sm text-muted-foreground">
              Cada tema del resumen muestra estas secciones, en este orden. El título del tema y la frase de la clase
              que lo respalda se incluyen siempre.
            </p>
          </div>

          <ol className="flex flex-col gap-4">
            {sections.map((section, i) => {
              const label = section.name.trim() || `Sección ${i + 1}`;
              const nameError = errors[`sections.${i}.name`];
              const descriptionError = errors[`sections.${i}.description`];
              const maxError = errors[`sections.${i}.maxItems`];
              return (
                <li key={section.id}>
                  <fieldset className="flex flex-col gap-4 rounded-xl border border-border p-4" disabled={busy}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <legend className="float-left text-sm font-medium">Sección {i + 1}</legend>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Subir «${label}»`}
                          disabled={i === 0}
                          onClick={() => move(i, -1)}
                        >
                          <ArrowUp aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Bajar «${label}»`}
                          disabled={i === sections.length - 1}
                          onClick={() => move(i, 1)}
                        >
                          <ArrowDown aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Quitar «${label}»`}
                          disabled={sections.length === 1}
                          onClick={() => edit(sections.filter((_, j) => j !== i))}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label htmlFor={`${section.id}-name`}>Nombre</Label>
                      <Input
                        id={`${section.id}-name`}
                        value={section.name}
                        maxLength={MAX_SECTION_NAME}
                        onChange={(event) => update(i, { name: event.target.value })}
                        aria-invalid={Boolean(nameError)}
                        aria-describedby={nameError ? `${section.id}-name-error` : undefined}
                        className="h-10"
                      />
                      {nameError && (
                        <p id={`${section.id}-name-error`} role="alert" className="text-sm text-destructive">
                          {nameError}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label htmlFor={`${section.id}-description`}>Qué debe contener</Label>
                      <textarea
                        id={`${section.id}-description`}
                        rows={2}
                        value={section.description}
                        maxLength={MAX_SECTION_DESCRIPTION}
                        onChange={(event) => update(i, { description: event.target.value })}
                        aria-invalid={Boolean(descriptionError)}
                        aria-describedby={
                          descriptionError
                            ? `${section.id}-description-error ${section.id}-description-help`
                            : `${section.id}-description-help`
                        }
                        className={TEXTAREA_CLASS}
                      />
                      {descriptionError && (
                        <p id={`${section.id}-description-error`} role="alert" className="text-sm text-destructive">
                          {descriptionError}
                        </p>
                      )}
                      <p id={`${section.id}-description-help`} className="text-sm text-muted-foreground">
                        Es la indicación que recibe la IA para esta sección.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label htmlFor={`${section.id}-max`}>Máximo de ideas por tema</Label>
                      <Input
                        id={`${section.id}-max`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={MAX_SECTION_ITEMS}
                        value={section.maxItems}
                        onChange={(event) => update(i, { maxItems: event.target.value })}
                        aria-invalid={Boolean(maxError)}
                        aria-describedby={maxError ? `${section.id}-max-error` : undefined}
                        className="h-10 w-24"
                      />
                      {maxError && (
                        <p id={`${section.id}-max-error`} role="alert" className="text-sm text-destructive">
                          {maxError}
                        </p>
                      )}
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={busy || sections.length >= MAX_SECTIONS}
              onClick={() => edit([...sections, { id: newSectionId(), name: "", description: "", maxItems: "3" }])}
            >
              <Plus aria-hidden />
              Agregar sección
            </Button>
            <p className="text-sm text-muted-foreground">
              {sections.length} de {MAX_SECTIONS} secciones
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="extraInstructions" className="text-lg font-medium">
            Instrucciones adicionales para la IA
          </Label>
          <textarea
            id="extraInstructions"
            rows={5}
            value={extraInstructions}
            disabled={busy}
            onChange={(event) => {
              setExtraInstructions(event.target.value);
              setErrors({});
              setNotice(null);
            }}
            aria-invalid={Boolean(errors.extraInstructions) || extraOver > 0}
            aria-describedby={
              errors.extraInstructions ? "extraInstructions-error extraInstructions-help" : "extraInstructions-help"
            }
            className={TEXTAREA_CLASS}
          />
          {errors.extraInstructions && (
            <p id="extraInstructions-error" role="alert" className="text-sm text-destructive">
              {errors.extraInstructions}
            </p>
          )}
          <p id="extraInstructions-help" className="text-sm text-muted-foreground">
            Opcional. Por ejemplo, el tono o el nivel de detalle. El resumen siempre incluye solo lo que se dictó en
            la clase: estas instrucciones no pueden cambiar eso.{" "}
            <span className={extraOver > 0 ? "font-medium text-destructive" : undefined}>
              {extraLength} de {MAX_EXTRA_INSTRUCTIONS} caracteres
              {extraOver > 0 ? ` (${extraOver === 1 ? "te sobra 1" : `te sobran ${extraOver}`})` : ""}.
            </span>
          </p>
        </div>

        {notice && (
          <Alert>
            <CheckCircle2 aria-hidden />
            <AlertDescription>
              {notice === "saved"
                ? "Estructura guardada. Se usa en los resúmenes que se generen desde ahora."
                : "Estructura restablecida. Los resúmenes nuevos vuelven a la estructura por defecto."}
            </AlertDescription>
          </Alert>
        )}

      </form>

      {/* Fuera del formulario de guardar: «Restablecer» tiene su propio formulario dentro del diálogo */}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" form={FORM_ID} size="lg" className="h-10" disabled={busy}>
          {saving ? "Guardando…" : "Guardar estructura"}
        </Button>

        {canReset && (
            <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
              <AlertDialogTrigger render={<Button type="button" variant="outline" size="lg" className="h-10" disabled={busy} />}>
                <RotateCcw aria-hidden />
                Restablecer
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Restablecer la estructura por defecto?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Se quitan tus secciones y las instrucciones adicionales. Los resúmenes nuevos vuelven a tener una
                    sola sección, «Ideas clave». Los resúmenes que ya existen no cambian.
                  </AlertDialogDescription>
                </AlertDialogHeader>

                {resetError && (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden />
                    <AlertDescription className="text-destructive">{resetError}</AlertDescription>
                  </Alert>
                )}

                <form action={resetAction}>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={resetting}>Cancelar</AlertDialogCancel>
                    <Button type="submit" variant="destructive" disabled={resetting}>
                      {resetting ? "Restableciendo…" : "Sí, restablecer"}
                    </Button>
                  </AlertDialogFooter>
                </form>
              </AlertDialogContent>
            </AlertDialog>
        )}
      </div>
    </div>
  );
}

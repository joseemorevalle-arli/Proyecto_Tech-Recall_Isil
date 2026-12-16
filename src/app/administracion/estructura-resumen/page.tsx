import type { Metadata } from "next";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { requireAdmin, sessionIsAdmin } from "@/lib/auth/admin";
import { getSummaryStructureStatus } from "@/lib/config/summary-structure-store";
import { DEFAULT_STRUCTURE } from "@/lib/summary/structure";
import { StructureForm } from "./structure-form";

// Igual que en el inicio del panel: quien no es administrador no ve el título real en la pestaña
export async function generateMetadata(): Promise<Metadata> {
  return (await sessionIsAdmin())
    ? { title: "Estructura del resumen · Recall ISIL" }
    : { title: "Página no encontrada · Recall ISIL" };
}

const DATE_FORMAT = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Lima",
});

// Estructura del resumen de toda la aplicación: qué secciones tiene cada tema y qué se le pide a la IA.
export default async function EstructuraResumenPage() {
  // Cada página del panel vuelve a comprobar el rol: el layout no se ejecuta al navegar entre páginas
  await requireAdmin();
  const status = await getSummaryStructureStatus();

  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl">Estructura del resumen</h1>
        <p className="text-sm text-muted-foreground">
          Define las secciones que tiene cada tema del resumen de una clase y cómo debe redactarlas la IA. Vale para
          todos los estudiantes.
        </p>
      </div>

      {status.readFailed && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription className="text-destructive">
            No pudimos consultar la estructura guardada, así que lo que ves abajo es la estructura por defecto y puede
            no ser la que está en uso. Recarga la página antes de guardar: si guardas ahora, reemplazas la estructura
            actual.
          </AlertDescription>
        </Alert>
      )}

      {status.unreadable && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription className="text-destructive">
            No pudimos leer la estructura guardada. Los resúmenes se están generando con la estructura por defecto.
            Guarda una nueva para reemplazarla.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-1 rounded-xl border border-border px-4 py-3 text-sm">
        <p className="font-medium">
          {status.readFailed
            ? "Estructura no disponible"
            : status.unreadable
              ? "Estructura guardada no válida"
              : status.isCustom
              ? "Estructura personalizada"
              : "Estructura por defecto"}
        </p>
        <p className="text-muted-foreground">
          {status.isCustom && status.updatedAt
            ? `Última modificación: ${DATE_FORMAT.format(status.updatedAt)}. `
            : ""}
          Los cambios se aplican solo a los resúmenes que se generen desde ahora. Los que ya existen no cambian.
        </p>
      </div>

      <StructureForm initial={status.structure} defaults={DEFAULT_STRUCTURE} canReset={status.isCustom} />
    </section>
  );
}

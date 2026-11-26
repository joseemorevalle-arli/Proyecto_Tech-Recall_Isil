import type { Metadata } from "next";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { requireAdmin, sessionIsAdmin } from "@/lib/auth/admin";
import { getGeminiKeyStatus, type GeminiKeyStatus } from "@/lib/config/gemini-key-store";
import { GeminiKeyForm } from "./gemini-key-form";
import { RemoveGeminiKeyButton } from "./remove-gemini-key-button";

// Igual que en el inicio del panel: quien no es administrador no ve el título real en la pestaña
export async function generateMetadata(): Promise<Metadata> {
  return (await sessionIsAdmin())
    ? { title: "Clave de Gemini · Recall ISIL" }
    : { title: "Página no encontrada · Recall ISIL" };
}

const DATE_FORMAT = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Lima",
});

// Qué clave está usando la aplicación ahora mismo, en palabras
function describeSource(status: GeminiKeyStatus): { title: string; detail: string } {
  if (status.source === "stored") {
    return {
      title: "Clave cargada desde este panel",
      detail: "La usan todas las generaciones de curso, resumen y cuestionario.",
    };
  }
  if (status.source === "env") {
    return {
      title: "Clave del servidor",
      detail: "No hay una clave cargada desde este panel: se usa la de las variables de entorno del servidor (GEMINI_API_KEY).",
    };
  }
  return {
    title: "Sin clave",
    detail: "No hay ninguna clave de Gemini configurada. No se pueden generar cursos, resúmenes ni cuestionarios hasta que guardes una.",
  };
}

// Clave de Gemini de toda la aplicación. Solo administradores: la clave nunca se muestra completa,
// solo sus últimos 4 caracteres.
export default async function ClaveGeminiPage() {
  // Cada página del panel vuelve a comprobar el rol: el layout no se ejecuta al navegar entre páginas
  await requireAdmin();
  const status = await getGeminiKeyStatus();
  const source = describeSource(status);

  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl">Clave de Gemini</h1>
        <p className="text-sm text-muted-foreground">
          La clave con la que la aplicación genera cursos, resúmenes y cuestionarios. Vale para todos los estudiantes
          y se guarda cifrada.
        </p>
      </div>

      {status.storedUnreadable && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription className="text-destructive">
            {status.hasStored
              ? "Hay una clave guardada que no se puede leer. Suele pasar cuando cambia la clave de cifrado del servidor. Mientras tanto se usa la clave del servidor: vuelve a guardar la clave para corregirlo."
              : "No pudimos consultar la clave guardada en la base de datos. Mientras tanto se usa la clave del servidor. Recarga la página en unos minutos."}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-border px-5 py-4">
        <h2 className="text-lg font-medium">Clave en uso</h2>
        <dl className="flex flex-col gap-3 text-sm">
          <div className="flex flex-col gap-1">
            <dt className="text-muted-foreground">Origen</dt>
            <dd>
              <span className="font-medium">{source.title}</span>
              <span className="block text-muted-foreground">{source.detail}</span>
            </dd>
          </div>
          {status.maskedKey && (
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Termina en</dt>
              <dd className="font-mono">{status.maskedKey}</dd>
            </div>
          )}
          {status.source === "stored" && status.updatedAt && (
            <div className="flex flex-col gap-1">
              <dt className="text-muted-foreground">Guardada el</dt>
              <dd>{DATE_FORMAT.format(status.updatedAt)}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-border px-5 py-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-medium">{status.hasStored ? "Cambiar la clave" : "Guardar una clave"}</h2>
          <p className="text-sm text-muted-foreground">
            La clave nueva reemplaza a la anterior y se usa desde la siguiente generación. No la comprobamos con
            Gemini al guardarla: revisa que esté completa.
          </p>
        </div>

        {!status.encryptionReady && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden />
            <AlertDescription className="text-destructive">
              Todavía no se puede guardar una clave: al servidor le falta la clave de cifrado. Agrega la variable de
              entorno CONFIG_ENCRYPTION_KEY y reinicia la aplicación.
            </AlertDescription>
          </Alert>
        )}

        <GeminiKeyForm canSave={status.encryptionReady} hasStoredKey={status.hasStored} />
      </div>

      {status.hasStored && (
        <div className="flex flex-col gap-3 rounded-xl border border-border px-5 py-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-medium">Quitar la clave guardada</h2>
            <p className="text-sm text-muted-foreground">
              La aplicación vuelve a usar la clave de las variables de entorno del servidor.
            </p>
          </div>
          <div>
            <RemoveGeminiKeyButton />
          </div>
        </div>
      )}
    </section>
  );
}

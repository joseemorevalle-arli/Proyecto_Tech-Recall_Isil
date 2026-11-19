import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, ListChecks, Video, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Recall ISIL · Repasa tus clases con IA",
  description:
    "Sube el sílabo, registra tus clases de Zoom y repasa con un resumen por temas y un cuestionario de 10 preguntas.",
};

// Los 3 pasos del criterio de aceptación de la HU01: sílabo, clase y repaso
const STEPS: { title: string; description: string; icon: LucideIcon }[] = [
  {
    title: "Sílabo",
    description:
      "Sube el sílabo oficial de tu curso en PDF y Recall ISIL arma el curso con sus unidades y sesiones.",
    icon: FileText,
  },
  {
    title: "Clase",
    description:
      "Registra cada clase con el enlace de su grabación de Zoom y obtén su transcripción.",
    icon: Video,
  },
  {
    title: "Repaso",
    description:
      "Estudia con el resumen por temas y pon a prueba lo aprendido con un cuestionario de 10 preguntas.",
    icon: ListChecks,
  },
];

// HU01: página de inicio. Con una sesión válida (verificada en el servidor, no solo la cookie) se va
// directo a «Mis cursos» (escenario 2); sin sesión se muestra la propuesta de valor (escenario 1).
export default async function Home() {
  if (await getSession()) redirect("/cursos");

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-border px-4 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <span className="font-heading bg-gradient-to-r from-brand-gradient-from to-brand-gradient-to bg-clip-text text-xl text-transparent">
            Recall ISIL
          </span>
          <Link href="/iniciar-sesion" className={buttonVariants({ variant: "ghost" })}>
            Iniciar sesión
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4">
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 py-16 text-center sm:py-24">
          <p className="text-sm text-muted-foreground">
            Para estudiantes de ISIL que trabajan y estudian
          </p>
          <h1 className="font-heading text-3xl leading-tight text-balance sm:text-5xl">
            Convierte cada clase grabada en un{" "}
            <span className="bg-gradient-to-r from-brand-gradient-from to-brand-gradient-to bg-clip-text text-transparent">
              resumen y un cuestionario
            </span>
          </h1>
          <p className="max-w-2xl text-base text-pretty text-muted-foreground sm:text-lg">
            Recall ISIL organiza tu curso a partir del sílabo oficial y, con la transcripción de
            cada grabación de Zoom, te prepara el repaso para que estudies en minutos lo que se vio
            en clase.
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/crear-cuenta" className={buttonVariants({ size: "lg", className: "h-11 px-6" })}>
              Crear cuenta
            </Link>
            <Link
              href="/iniciar-sesion"
              className={buttonVariants({ variant: "outline", size: "lg", className: "h-11 px-6" })}
            >
              Iniciar sesión
            </Link>
          </div>
        </section>

        <section aria-labelledby="como-funciona" className="mx-auto max-w-5xl pb-16 sm:pb-24">
          <h2 id="como-funciona" className="font-heading mb-6 text-center text-2xl">
            Cómo funciona
          </h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <step.icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-heading text-lg">
                    <span className="text-muted-foreground">{index + 1}.</span> {step.title}
                  </h3>
                </div>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-border px-4 py-6 text-center text-xs text-muted-foreground">
        Recall ISIL · Proyecto Tecnológico · ISIL 2026-2
      </footer>
    </div>
  );
}

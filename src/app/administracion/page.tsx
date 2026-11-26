import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { requireAdmin, sessionIsAdmin } from "@/lib/auth/admin";

// El título de la pestaña también depende del rol: con un `metadata` fijo, quien no es administrador
// vería «Administración» en la pestaña aunque la página diga «no encontrada», y eso revela que el panel existe.
export async function generateMetadata(): Promise<Metadata> {
  return (await sessionIsAdmin())
    ? { title: "Administración · Recall ISIL" }
    : { title: "Página no encontrada · Recall ISIL" }; // el mismo título de src/app/not-found.tsx
}

// HU21: inicio del panel administrativo. Las demás opciones (estructura del resumen, administradores,
// usuarios y cursos) llegan con sus propias HU y se suman al menú del layout.
export default async function AdministracionPage() {
  // Cada página del panel vuelve a comprobar el rol: el layout no se ejecuta al navegar entre páginas
  const { email } = await requireAdmin();

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl">Panel administrativo</h1>
        <p className="text-sm text-muted-foreground">Sesión iniciada como {email}</p>
      </div>

      {/* Las opciones del panel están en el menú; aquí solo se confirma el acceso */}
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-12 text-center">
        <ShieldCheck className="size-8 text-muted-foreground" aria-hidden />
        <h2 className="text-lg font-medium">Tu acceso de administrador está activo</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Elige una opción del menú. Las demás opciones de administración aparecerán ahí a medida que se habiliten.
        </p>
      </div>
    </section>
  );
}

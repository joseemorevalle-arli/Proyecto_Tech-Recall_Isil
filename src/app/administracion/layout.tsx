import Link from "next/link";
import { ArrowLeft, KeyRound, LayoutDashboard, ListTree } from "lucide-react";
import { requireAdmin } from "@/lib/auth/admin";
import { AdminNavLink } from "./admin-nav-link";

// Layout del panel administrativo (HU21). Comprueba el rol en la primera carga; como no se vuelve a
// ejecutar al navegar entre páginas, cada página y cada Server Action del panel llama también a requireAdmin().
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { email } = await requireAdmin();

  return (
    <div className="min-h-svh">
      <header className="border-b border-border px-4 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Link
            href="/administracion"
            className="font-heading bg-gradient-to-r from-brand-gradient-from to-brand-gradient-to bg-clip-text text-xl text-transparent outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Recall ISIL · Administración
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted-foreground">{email}</span>
            <Link
              href="/cursos"
              className="inline-flex items-center gap-1 text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Volver a la aplicación
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:flex-row">
        {/* Menú del panel: las demás HU del administrador agregan aquí sus opciones */}
        <nav aria-label="Panel administrativo" className="md:w-56 md:shrink-0">
          <ul className="flex flex-row flex-wrap gap-2 md:flex-col">
            <li>
              <AdminNavLink href="/administracion" exact>
                <LayoutDashboard className="size-4" aria-hidden />
                Inicio
              </AdminNavLink>
            </li>
            <li>
              <AdminNavLink href="/administracion/estructura-resumen">
                <ListTree className="size-4" aria-hidden />
                Estructura del resumen
              </AdminNavLink>
            </li>
            <li>
              <AdminNavLink href="/administracion/clave-gemini">
                <KeyRound className="size-4" aria-hidden />
                Clave de Gemini
              </AdminNavLink>
            </li>
          </ul>
        </nav>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

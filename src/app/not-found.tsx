import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

// Misma página para una dirección que no existe y para notFound(). Así el panel administrativo (HU21)
// no se distingue de una ruta inexistente: ni por el contenido ni por el título de la pestaña.
export const metadata: Metadata = { title: "Página no encontrada · Recall ISIL" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-heading text-2xl">Página no encontrada</h1>
      <p className="text-sm text-muted-foreground">La dirección que abriste no existe o ya no está disponible.</p>
      <Link href="/" className={buttonVariants({ size: "lg" })}>
        Ir al inicio
      </Link>
    </main>
  );
}

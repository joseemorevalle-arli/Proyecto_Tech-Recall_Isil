import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileUp } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSession } from "@/lib/auth/session";
import { UPLOAD_SYLLABUS_PATH } from "../utils";
import { CourseCreateForm } from "./course-create-form";

export const metadata: Metadata = { title: "Crear curso · Recall ISIL" };

// HU28: alta manual de un curso, solo con el nombre (las unidades y sesiones se agregan luego con
// «Editar curso»). Verifica la sesión como el resto de «Mis cursos»; la Server Action la vuelve a verificar.
export default async function NuevoCursoPage() {
  await requireSession();

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Link href="/cursos" className={buttonVariants({ variant: "ghost", className: "self-start" })}>
        <ArrowLeft aria-hidden />
        Volver a Mis cursos
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            <h1>Crear curso</h1>
          </CardTitle>
          <CardDescription>
            Escribe el nombre y guarda. Podrás agregarle unidades y sesiones después, desde
            «Editar curso».
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {/* Escenario 4 de la HU28: el sílabo se recomienda, pero no es requisito.
              role="status" para que el lector de pantalla lo anuncie como aviso y no como error */}
          <Alert role="status" className="border-amber-400/40">
            <FileUp aria-hidden className="text-amber-400" />
            <AlertDescription>
              <p>
                Recomendado: sube el sílabo oficial de tu curso en PDF y Recall arma las unidades y
                sesiones por ti.
              </p>
              <Link href={UPLOAD_SYLLABUS_PATH} className="font-medium">
                Subir sílabo
              </Link>
            </AlertDescription>
          </Alert>

          <CourseCreateForm />
        </CardContent>
      </Card>
    </section>
  );
}

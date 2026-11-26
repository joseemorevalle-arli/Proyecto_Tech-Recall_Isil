import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CircleCheck, FileUp, Plus } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireSession } from "@/lib/auth/session";
import { listCourses } from "@/lib/courses/queries";
import { countSessions, type Course } from "@/lib/courses/schema";
import { LogoutButton } from "../logout-button";
import { CREATE_COURSE_PATH, UPLOAD_SYLLABUS_PATH, plural } from "./utils";

export const metadata: Metadata = { title: "Mis cursos · Recall ISIL" };

// HU07: lista de los cursos del estudiante. Solo lee users/{uid}/courses con el uid de la sesión.
export default async function CursosPage({
  searchParams,
}: {
  // ?eliminado=1: se acaba de eliminar un curso (CRUD de cursos)
  searchParams: Promise<{ eliminado?: string | string[] }>;
}) {
  const { eliminado } = await searchParams;
  const session = await requireSession();
  const courses = await listCourses(session.uid);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl">Mis cursos</h1>
          <p className="text-sm text-muted-foreground">{session.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {courses.length > 0 && (
            <>
              <Link
                href={UPLOAD_SYLLABUS_PATH}
                className={buttonVariants({ size: "lg" })}
              >
                <FileUp aria-hidden />
                Subir sílabo
              </Link>
              <Link
                href={CREATE_COURSE_PATH}
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <Plus aria-hidden />
                Crear curso
              </Link>
            </>
          )}
          <LogoutButton />
        </div>
      </div>

      {eliminado === "1" && (
        <Alert className="text-green-400">
          <CircleCheck aria-hidden />
          <AlertTitle>Curso eliminado</AlertTitle>
          <AlertDescription>El curso y sus clases se borraron.</AlertDescription>
        </Alert>
      )}

      {courses.length === 0 ? (
        <EmptyCourses />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CourseCard({ course }: { course: Course }) {
  const units = course.units.length;
  const sessions = countSessions(course);

  return (
    <Link
      href={`/cursos/${course.id}`}
      className="group block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="h-full transition-colors group-hover:bg-muted/60 group-hover:ring-primary/60">
        <CardHeader>
          <CardTitle className="text-lg break-words">{course.name}</CardTitle>
          <CardDescription>
            {plural(units, "unidad", "unidades")} ·{" "}
            {plural(sessions, "sesión", "sesiones")}
          </CardDescription>
        </CardHeader>
      </Card>
    </Link>
  );
}

// Escenario 2 de la HU07 y escenario 3 de la HU28: sin cursos, se ofrecen dos caminos para empezar
function EmptyCourses() {
  return (
    <Card className="border border-dashed border-border ring-0">
      <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <BookOpen className="size-6 text-muted-foreground" aria-hidden />
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-lg">Aún no tienes cursos</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Sube el sílabo oficial de tu curso y armaremos sus unidades y sesiones, o crea el curso
            a mano.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Link
            href={UPLOAD_SYLLABUS_PATH}
            className={buttonVariants({ size: "lg" })}
          >
            <FileUp aria-hidden />
            Subir sílabo
          </Link>
          <Link
            href={CREATE_COURSE_PATH}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <Plus aria-hidden />
            Crear curso
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

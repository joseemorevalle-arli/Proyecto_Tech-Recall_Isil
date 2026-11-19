import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSession } from "@/lib/auth/session";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Restablecer contraseña · Recall ISIL" };

// HU15: «¿Olvidaste tu contraseña?». La contraseña nueva se crea en la página de Firebase que abre el enlace.
export default async function RestablecerContrasenaPage() {
  // Igual que «Iniciar sesión»: con una sesión válida se va directo a sus cursos
  if (await getSession()) redirect("/cursos");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-xl">
          <h1>Restablecer contraseña</h1>
        </CardTitle>
        <CardDescription>
          Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva contraseña.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResetForm />
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        ¿Ya la recordaste?&nbsp;
        <Link href="/iniciar-sesion" className="text-primary underline-offset-4 hover:underline">
          Iniciar sesión
        </Link>
      </CardFooter>
    </Card>
  );
}

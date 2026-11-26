import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { adminDb } from "@/lib/firebase/admin";
import { ADMIN_COLLECTION, decideAdminAccess, hasAdminRole, type AdminReader } from "./admin-role";
import { getSession, type Session } from "./session";

// Lee admins/{uid}. Sin caché entre peticiones: quitar el rol corta el acceso de inmediato.
const readAdminDoc: AdminReader = async (uid) =>
  (await adminDb().collection(ADMIN_COLLECTION).doc(uid).get()).exists;

// cache() solo evita repetir la lectura dentro de la misma petición. El rol no va en la cookie.
export const isAdmin = cache(async (uid: string): Promise<boolean> => hasAdminRole(uid, readAdminDoc));

// Para el layout, CADA página y cada Server Action de /administracion (el layout no se vuelve a ejecutar
// al navegar entre páginas). Sin sesión envía a iniciar sesión; sin el rol responde «no encontrada»: lo que ve
// el usuario es igual a una dirección inexistente. La respuesta cruda de Next no es idéntica (ver README, riesgos).
export async function requireAdmin(): Promise<Session> {
  const session = await getSession();
  const access = await decideAdminAccess(session, readAdminDoc);
  if (access === "login") redirect("/iniciar-sesion");
  if (access === "not-found") notFound();
  return session!;
}

// Para mostrar u ocultar el acceso al panel sin forzar nada: devuelve false si no hay sesión o no es admin.
export async function sessionIsAdmin(): Promise<boolean> {
  const session = await getSession();
  return session ? isAdmin(session.uid) : false;
}

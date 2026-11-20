import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { adminDb } from "@/lib/firebase/admin";
import { ADMIN_COLLECTION, hasAdminRole } from "./admin-role";
import { getSession, requireSession, type Session } from "./session";

// Lee admins/{uid} en cada petición (cache() solo evita repetir la lectura dentro de la misma petición).
// El rol no va en la cookie: si un administrador le quita el rol a alguien, el acceso se corta de inmediato.
export const isAdmin = cache(async (uid: string): Promise<boolean> =>
  hasAdminRole(uid, async (id) => (await adminDb().collection(ADMIN_COLLECTION).doc(id).get()).exists),
);

// Para el layout, cada página y cada Server Action de /administracion (el layout no se vuelve a ejecutar
// al navegar entre páginas). Sin sesión envía a iniciar sesión; sin el rol responde «no encontrada»,
// igual que una dirección que no existe, para no revelar que el panel existe.
export async function requireAdmin(): Promise<Session> {
  const session = await requireSession();
  if (!(await isAdmin(session.uid))) notFound();
  return session;
}

// Para mostrar u ocultar el acceso al panel sin forzar nada: devuelve false si no hay sesión o no es admin.
export async function sessionIsAdmin(): Promise<boolean> {
  const session = await getSession();
  return session ? isAdmin(session.uid) : false;
}

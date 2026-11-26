// HU21: regla pura del rol de administrador (sin Firebase, para poder probarla sola).
// El rol vive en admins/{uid}, NO en users/{uid}: las reglas de Firestore dejan al dueño escribir en
// su propio users/{uid}, y un rol guardado ahí se lo podría dar él mismo. admins/ solo la toca el servidor.
export const ADMIN_COLLECTION = "admins";

// Mismos IDs válidos que los cursos: evita que un uid manipulado apunte a otra ruta de Firestore.
// scripts/admin-target.mjs repite este patrón (un script de Node no puede importar este archivo):
// una prueba comprueba que los dos sean iguales.
export const UID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

export type AdminReader = (uid: string) => Promise<boolean>;

// Dice si la cuenta es administradora. Falla cerrado: ante un uid raro o un error al leer, responde false.
// No guarda resultados entre llamadas: quitar el rol corta el acceso en la siguiente petición.
export async function hasAdminRole(uid: string, read: AdminReader): Promise<boolean> {
  if (!UID_PATTERN.test(uid)) return false;
  try {
    return await read(uid);
  } catch (error) {
    // Solo el nombre del error: el mensaje podría traer rutas o uids
    console.error("No se pudo comprobar el rol de administrador:", error instanceof Error ? error.name : "desconocido");
    return false;
  }
}

// Qué debe pasar con una petición al panel. requireAdmin() ejecuta esta decisión con redirect() y notFound():
// "login" = sin sesión, "not-found" = con sesión pero sin el rol (se ve igual que una ruta inexistente),
// "ok" = administrador. Separarla permite probar E1, E2 y E3 con comportamiento real.
export type AdminAccess = "login" | "not-found" | "ok";

export async function decideAdminAccess(
  session: { uid: string } | null,
  read: AdminReader,
): Promise<AdminAccess> {
  if (!session) return "login";
  return (await hasAdminRole(session.uid, read)) ? "ok" : "not-found";
}

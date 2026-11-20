// HU21: regla pura del rol de administrador (sin Firebase, para poder probarla sola).
// El rol vive en admins/{uid}, NO en users/{uid}: las reglas de Firestore dejan al dueño escribir en
// su propio users/{uid}, y un rol guardado ahí se lo podría dar él mismo. admins/ solo la toca el servidor.
export const ADMIN_COLLECTION = "admins";

// Mismos IDs válidos que los cursos: evita que un uid manipulado apunte a otra ruta de Firestore
const UID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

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

// HU21: decide contra qué Firebase actúa make-admin. Se separa para que el script no mezcle entornos.
// Con las dos variables de emuladores va al emulador; con ninguna y con credenciales, al proyecto real;
// con solo una de las dos se detiene: Auth y Firestore quedarían en entornos distintos
// (el uid saldría del emulador y el documento se escribiría en el proyecto real).

// Mismos IDs válidos que src/lib/auth/admin-role.ts (un script de Node no puede importar ese archivo):
// un uid fuera de este formato nunca daría acceso. Una prueba (admin-role.test.ts) comprueba que sean iguales.
export const UID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

export function resolveTarget(env) {
  const authEmu = Boolean(env.FIREBASE_AUTH_EMULATOR_HOST);
  const dbEmu = Boolean(env.FIRESTORE_EMULATOR_HOST);

  if (authEmu !== dbEmu) {
    return {
      ok: false,
      error:
        "Define las dos variables de emuladores (FIREBASE_AUTH_EMULATOR_HOST y FIRESTORE_EMULATOR_HOST) o ninguna. Con solo una, el script mezclaría el emulador con el proyecto real.",
    };
  }
  if (authEmu && dbEmu) {
    return { ok: true, kind: "emulator", projectId: env.FIREBASE_PROJECT_ID || "demo-recall-isil" };
  }

  const projectId = env.FIREBASE_PROJECT_ID;
  const clientEmail = env.FIREBASE_CLIENT_EMAIL;
  const privateKey = env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) {
    return {
      ok: false,
      error:
        "No hay emuladores ni credenciales de Firebase. Define FIREBASE_AUTH_EMULATOR_HOST y FIRESTORE_EMULATOR_HOST, o las variables FIREBASE_* en .env.local.",
    };
  }
  return { ok: true, kind: "real", projectId, clientEmail, privateKey };
}

// HU21, escenario 6: da el rol de administrador a una cuenta que ya existe, sin editar la base de datos a mano.
// Uso: npm run make-admin -- correo@mail.isil.pe
// Con los emuladores encendidos usa FIREBASE_AUTH_EMULATOR_HOST y FIRESTORE_EMULATOR_HOST (ver README).
// Con el proyecto real usa las variables de Firebase de .env.local.
import { cert, deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { resolveTarget, UID_PATTERN } from "./admin-target.mjs";

// Lee .env.local sin pisar las variables que ya existen
try {
  process.loadEnvFile(".env.local");
} catch {
  // sin .env.local se usan solo las variables del entorno
}

const env = process.env;
const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!email.includes("@")) {
  console.error("Indica el correo de la cuenta: npm run make-admin -- correo@mail.isil.pe");
  process.exit(1);
}

const target = resolveTarget(env);
if (!target.ok) {
  console.error(target.error);
  process.exit(1);
}
// Se dice contra qué Firebase se va a escribir, para no darse cuenta después
console.log(
  target.kind === "emulator"
    ? `Destino: emuladores de Firebase (${target.projectId}).`
    : `Destino: proyecto REAL de Firebase (${target.projectId}).`,
);
const options =
  target.kind === "emulator"
    ? { projectId: target.projectId }
    : { credential: cert({ projectId: target.projectId, clientEmail: target.clientEmail, privateKey: target.privateKey }) };

const app = initializeApp(options);
let exitCode = 0;
try {
  let user;
  try {
    user = await getAuth(app).getUserByEmail(email);
  } catch (error) {
    if (error?.code !== "auth/user-not-found") throw error;
    console.error(`No existe una cuenta con el correo ${email}. Primero debe registrarse en la aplicación.`);
    exitCode = 1;
  }
  if (user && !UID_PATTERN.test(user.uid)) {
    // El panel rechaza uids con este formato: crear el documento no daría acceso y confundiría
    console.error("El uid de esa cuenta tiene un formato que el panel no acepta; no se creó el rol.");
    exitCode = 1;
  } else if (user) {
    const ref = getFirestore(app).doc(`admins/${user.uid}`);
    if ((await ref.get()).exists) {
      console.log(`${email} ya era administrador.`);
    } else {
      await ref.create({ email, createdAt: FieldValue.serverTimestamp(), grantedBy: "make-admin" });
      console.log(`✓ ${email} ahora es administrador.`);
    }
  }
} catch (error) {
  console.error("No se pudo dar el rol:", error?.code ?? error?.name ?? "error desconocido");
  exitCode = 1;
} finally {
  await deleteApp(app);
}
process.exit(exitCode);

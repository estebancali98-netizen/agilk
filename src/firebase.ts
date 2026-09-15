import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  initializeFirestore,
  getFirestore,
  doc,
  getDoc,
  Firestore,
  setLogLevel,
} from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

// Mute internal transient Firestore offline/retry warnings in development/iframe
try {
  setLogLevel("silent");
} catch {
  // Ignore if unsupported
}

// Initialize Firebase SDK with single instance guard
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore with force long polling to guarantee stable connectivity in iframe/sandbox environments
let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(
    app,
    {
      experimentalForceLongPolling: true,
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  // If already initialized, retrieve existing instance
  firestoreInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = firestoreInstance;
export const auth = getAuth(app);

// Connection test utility as mandated by Firebase skill
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, "configuracion", "test_connection"));
    return snap !== null;
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.info("Firestore operando en modo offline/caché local:", error.message);
    }
    return false;
  }
}


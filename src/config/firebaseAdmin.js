import path from "path";
import { fileURLToPath } from "url";
import { initializeApp, getApps, getApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const initializeFirebase = () => {
  try {
    if (getApps().length > 0) {
      return getApp();
    }

    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      const app = initializeApp({
        credential: cert(serviceAccount),
      });
      console.log("Firebase Admin initialized via service account JSON!");
      return app;
    }

    if (
      process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
    ) {
      const app = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
        }),
      });
      console.log("Firebase Admin initialized via environment credentials!");
      return app;
    }

    // Fallback: projectId alone lets Firebase Admin verify ID tokens via Google public keys
    const projectId = process.env.FIREBASE_PROJECT_ID || "bazar-d7fc3";
    const app = initializeApp({ projectId });
    console.log(
      `Firebase Admin initialized for token verification (${projectId})`
    );
    return app;
  } catch (error) {
    console.error("Firebase initialization failed:", error.message);
    throw error;
  }
};

export const adminAuth = {
  verifyIdToken: async (token) => {
    const app = initializeFirebase();
    return getAuth(app).verifyIdToken(token);
  },
};

export default initializeFirebase;

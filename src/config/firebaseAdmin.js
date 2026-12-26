
import admin from "firebase-admin";
import dotenv from "dotenv";

dotenv.config();

const initializeFirebase = () => {
  try {
    // Check if Firebase is already initialized
    if (admin.apps.length > 0) {
      return admin.app();
    }

    // Check Firebase credentials
    if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT is not defined in .env"
      );
    }

    // Initialize Firebase Admin
    const serviceAccount = JSON.parse(
      process.env.FIREBASE_SERVICE_ACCOUNT
    );

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });

    console.log("Firebase Admin initialized successfully!");

    return admin.app();

  } catch (error) {
    console.error("Firebase initialization failed:", error.message);
    throw error;
  }
};

export default initializeFirebase;

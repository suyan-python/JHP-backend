import "dotenv/config";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

const serviceAccountValue = process.env.FIREBASE_SERVICE_ACCOUNT;

if (!serviceAccountValue) {
  throw new Error(
    "FIREBASE_SERVICE_ACCOUNT is missing from environment variables.",
  );
}

let serviceAccount;

try {
  serviceAccount = JSON.parse(serviceAccountValue);
} catch {
  throw new Error("FIREBASE_SERVICE_ACCOUNT contains invalid JSON.");
}

const firebaseApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: cert(serviceAccount),
      });

export const firebaseMessaging = getMessaging(firebaseApp);

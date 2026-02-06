// services/firebase.ts

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, initializeAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { Platform } from "react-native";

const firebaseConfig = {
  apiKey: "AIzaSyCcTBZqxDNjKs2d8y3BJNl9pA1zfira-mg",
  authDomain: "budgetflow-b928a.firebaseapp.com",
  projectId: "budgetflow-b928a",
  storageBucket: "budgetflow-b928a.firebasestorage.app",
  messagingSenderId: "354384128484",
  appId: "1:354384128484:web:7f490105663476d948fff1",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// ✅ Fix web warning + keep native working
export const auth =
  Platform.OS === "web"
    ? getAuth(app)
    : initializeAuth(app, {
        persistence: undefined as any,
      });

export const db = getFirestore(app);
export const storage = getStorage(app);

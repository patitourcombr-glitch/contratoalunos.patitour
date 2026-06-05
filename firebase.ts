
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyDZVRp0upL5epEhWCh2jVkAV3fvjiOl4QQ",
  authDomain: "contrato-alunos.firebaseapp.com",
  projectId: "contrato-alunos",
  storageBucket: "contrato-alunos.firebasestorage.app",
  messagingSenderId: "270219925962",
  appId: "1:270219925962:web:e3100bd17977c5fa191733",
  measurementId: "G-STT51RDKRT"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;

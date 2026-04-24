// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAjLmzQhQvdSLM4BEIKlPHoQfMTjkxo434",
  authDomain: "attendance-system-e5f6f.firebaseapp.com",
  projectId: "attendance-system-e5f6f",
  storageBucket: "attendance-system-e5f6f.firebasestorage.app",
  messagingSenderId: "449841040963",
  appId: "1:449841040963:web:48961ff8f9c7f4c8a30ef6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// ✅ Auth
export const auth = getAuth(app);

// ✅ Firestore (THIS FIXES YOUR ERROR)
export const db = getFirestore(app);
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAJ_ZJG1npZpIbrif5qa01GnesY0dr9zBo",
  authDomain: "scalewitholaiya-projects.firebaseapp.com",
  projectId: "scalewitholaiya-projects",
  storageBucket: "scalewitholaiya-projects.firebasestorage.app",
  messagingSenderId: "785832531806",
  appId: "1:785832531806:web:58949a5f019452e82c61cf",
  measurementId: "G-CSJSR6B5XZ"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };

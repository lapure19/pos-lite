// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC2_MDMLofdf7S4AxrK-tJ0N6ZGzlpG-w4",
  authDomain: "pos-lite-93650.firebaseapp.com",
  projectId: "pos-lite-93650",
  storageBucket: "pos-lite-93650.appspot.com", // correct URL
  messagingSenderId: "584702441284",
  appId: "1:584702441284:web:a235492dced7036b1f8911",
  measurementId: "G-ESS579R0XB"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Firestore & Storage
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;


import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDUIZ0TtgO0CGAXzHyibgGjuoAotUBWxUs",
  authDomain: "lumiere-skin-787ef.firebaseapp.com",
  projectId: "lumiere-skin-787ef",
  storageBucket: "lumiere-skin-787ef.firebasestorage.app",
  messagingSenderId: "790684581491",
  appId: "1:790684581491:web:6313de47e4dd72477df406",
  measurementId: "G-JWWR01PPRQ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);


import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";

import { auth } from "./firebase";

// Create new account
export const signupUser = async (email, password) => {
  return await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );
};

// Login existing user
export const loginUser = async (email, password) => {
  return await signInWithEmailAndPassword(
    auth,
    email,
    password
  );
};

// Logout user
export const logoutUser = async () => {
  return await signOut(auth);
};

// Check login session
export const listenToAuth = (callback) => {
  return onAuthStateChanged(auth, callback);
};

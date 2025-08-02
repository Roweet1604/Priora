// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { browserLocalPersistence, getAuth, GoogleAuthProvider, setPersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";


// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCtEmRhyBCEZk7PVW5BF0z8RE7x-TfDKdQ",
  authDomain: "priora-b668c.firebaseapp.com",
  projectId: "priora-b668c",
  storageBucket: "priora-b668c.firebasestorage.app",
  messagingSenderId: "782124220544",
  appId: "1:782124220544:web:be73fb642acc09d9d86665",
  measurementId: "G-FG3NCGD5N3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Configure Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

setPersistence(auth, browserLocalPersistence)
  .then(() => {
    console.log("Auth persistence set to browserLocalPersistence");
  })
  .catch((error) => {
    console.error("Failed to set auth persistence:", error);
  });
  
export default app;
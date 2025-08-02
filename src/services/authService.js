import { createUserWithEmailAndPassword, fetchSignInMethodsForEmail, signInWithEmailAndPassword, signInWithPopup, signOut } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, googleProvider, storage } from "../config/firebase";





import { getDocs, query, where } from "firebase/firestore";

export const loginUser = async (identifier, password) => {
  const isEmail = identifier.includes('@');

  if (isEmail) {
    // Login client via Firebase Auth
    const userCredential = await signInWithEmailAndPassword(auth, identifier, password);
    const user = userCredential.user;

    const userDoc = await getDoc(doc(db, "users", user.uid));
    if (userDoc.exists()) {
      return {
        user: user,
        role: userDoc.data().role,
        companyId: userDoc.data().companyId || null
      };
    } else {
      throw new Error("User profile not found");
    }
  } else {
    // Login employee using username/password from Firestore
    const q = query(collection(db, "users"), where("username", "==", identifier));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) throw new Error("Employee not found");

    const docSnap = querySnapshot.docs[0];
    const userData = docSnap.data();

    if (userData.password !== password) throw new Error("Incorrect password");

    return {
      user: { uid: docSnap.id, email: userData.email || "", displayName: userData.name },
      role: userData.role,
      companyId: userData.companyId || null
    };
  }
};


export const loginWithGoogle = async () => {
  try {
    // Clear any existing auth state
    await signOut(auth).catch(() => {});
    
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    
    if (!user || !user.email) {
      throw new Error('Google sign-in failed: No user data received');
    }
    
    // Check if user profile exists
    const userDoc = await getDoc(doc(db, "users", user.uid));
    
    if (!userDoc.exists()) {
      // Create new user profile with default client role
      await setDoc(doc(db, "users", user.uid), {
        name: user.displayName || user.email.split('@')[0],
        email: user.email,
        role: "client",
        companyId: user.uid, // Use UID as company ID for new clients
        createdAt: new Date().toISOString()
      });
      
      return {
        user: user,
        role: "client",
        companyId: user.uid,
        isNewUser: false // Skip pricing page
      };
    } else {
      const userData = userDoc.data();
      return {
        user: user,
        role: userData.role,
        companyId: userData.companyId || user.uid,
        isNewUser: false
      };
    }
  } catch (error) {
    console.error('Google sign-in error:', error);
    
    if (error.code === 'auth/popup-closed-by-user') {
      throw new Error('Sign-in was cancelled. Please try again.');
    } else if (error.code === 'auth/popup-blocked') {
      throw new Error('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
    } else if (error.code === 'auth/unauthorized-domain') {
      throw new Error('This domain is not authorized for Google sign-in. Please contact support.');
    } else if (error.code === 'auth/operation-not-allowed') {
      throw new Error('Google sign-in is not enabled. Please contact support.');
    } else {
      throw new Error(`Google sign-in failed: ${error.message}`);
    }
  }
};

/**
 * Deletes an employee from Firestore by their UID
 * @param {string} employeeId - The UID of the employee to delete
 * @returns {Promise<void>}
 */
export const deleteEmployee = async (employeeId) => {
  try {
    await deleteDoc(doc(db, "users", employeeId));
    console.log(`Employee with UID ${employeeId} deleted successfully`);
  } catch (error) {
    throw new Error(`Failed to delete employee: ${error.message}`);
  }
};

export const registerUser = async (email, password, name) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Create user profile with default client role
    await setDoc(doc(db, "users", user.uid), {
      name: name,
      email: email,


      role: "client",
      companyId: user.uid, // Use UID as company ID for new clients
      createdAt: new Date().toISOString()
    });
    
    return {
      user: user,
      role: "client",
      companyId: user.uid,
      isNewUser: false // Skip pricing page
    };
  } catch (error) {
    throw new Error(error.message);
  }
};

export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    throw new Error(error.message);
  }
};

export const createEmployee = async (employeeData, companyId, clientEmail, clientPassword) => {
  try {
    // Check if email already exists
    const methods = await fetchSignInMethodsForEmail(auth, employeeData.email);
    if (methods.length > 0) {
      throw new Error(`Email ${employeeData.email} is already registered. Please use a different email address.`);
    }

    // Create employee user (temporarily signs in)
    const userCredential = await createUserWithEmailAndPassword(auth, employeeData.email, employeeData.password);
    const newEmployeeUid = userCredential.user.uid;

    // Save employee profile in Firestore
    await setDoc(doc(db, "users", newEmployeeUid), {
      name: employeeData.name,
      email: employeeData.email,
      password: employeeData.password,
      role: "employee",
      companyId: companyId,
      createdAt: new Date().toISOString()
    });

    // Sign out new employee
    await signOut(auth);

    // Restore client login
    await signInWithEmailAndPassword(auth, clientEmail, clientPassword);

    return { uid: newEmployeeUid, email: employeeData.email };
  } catch (error) {
    throw new Error(error.message || 'Failed to create employee');
  }
};


export const assignTask = async (taskData) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("User not authenticated");

    let attachmentURL = null;

    if (taskData.attachment instanceof File) {
      const storageRef = ref(storage, `attachments/${Date.now()}_${taskData.attachment.name}`);
      const snapshot = await uploadBytes(storageRef, taskData.attachment);
      attachmentURL = await getDownloadURL(snapshot.ref);
    }

    const payload = {
      createdBy: currentUser.uid,
      ...taskData,
      attachment: attachmentURL || null,
      status: "pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    

    console.log("Sending task to Firestore:", payload); // Debug log

    const taskRef = await addDoc(collection(db, "tasks"), payload);
    return taskRef.id;
  } catch (error) {
    console.error("Task creation failed:", error.message);
    throw new Error(error.message);
  }
};

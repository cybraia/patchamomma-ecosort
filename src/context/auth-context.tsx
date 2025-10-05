'use client';

import {
  createContext,
  useState,
  useEffect,
  type ReactNode,
  useCallback,
} from 'react';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  signInAnonymously,
  type User,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp, increment, Timestamp, FieldValue } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { AppUser } from '@/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  register: (email: string, password: string, name: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUserProfile: (name: string) => Promise<void>;
  updateUserScore: (points: number) => Promise<void>;
  signInAnonymously: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Helper to create user doc if not exists
  const createUserIfNotExists = async (uid: string, email: string | null) => {
    const userRef = doc(db, 'leaderboard', uid);
    const docSnap = await getDoc(userRef);
    if (!docSnap.exists()) {
      const newUserDoc = {
        score: 100,
        email: email,
        createdAt: serverTimestamp(),
      };
      setDoc(userRef, newUserDoc).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: userRef.path,
            operation: 'create',
            requestResourceData: newUserDoc,
        });
        errorEmitter.emit('permission-error', permissionError);
        throw serverError;
      });
    }
  };


  const fetchUserProfile = useCallback(async (firebaseUser: User): Promise<AppUser> => {
    const userRef = doc(db, 'leaderboard', firebaseUser.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const data = userSnap.data();
       // Set display name from Firestore if not set on auth user
      if (data.name && !firebaseUser.displayName) {
        await updateProfile(firebaseUser, { displayName: data.name });
        await firebaseUser.reload();
      }
      return {
        ...data,
        uid: firebaseUser.uid,
        name: firebaseUser.displayName,
        email: firebaseUser.email,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
      } as AppUser;
    } else {
      // This case handles anonymous users or first-time sign-ins where the doc might not exist yet.
      const newUser: AppUser = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        name: firebaseUser.displayName,
        score: 100,
        createdAt: new Date(),
      };
      const newUserDoc = {
        ...newUser,
        createdAt: serverTimestamp()
      }
      setDoc(userRef, newUserDoc).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: userRef.path,
          operation: 'create',
          requestResourceData: newUserDoc,
        });
        errorEmitter.emit('permission-error', permissionError);
        throw serverError;
      });
      return newUser;
    }
  }, []);
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userProfile = await fetchUserProfile(firebaseUser);
        setUser(userProfile);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [fetchUserProfile]);

  const register = async (email: string, password: string, name: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;
    await updateProfile(firebaseUser, { displayName: name });
    
    const userRef = doc(db, 'leaderboard', firebaseUser.uid);
    const newUser: { score: number, email: string, name: string, createdAt: FieldValue } = {
      score: 100,
      email: email,
      name: name,
      createdAt: serverTimestamp(),
    };
    
    setDoc(userRef, newUser).catch(async (serverError) => {
      const permissionError = new FirestorePermissionError({
        path: userRef.path,
        operation: 'create',
        requestResourceData: newUser,
      });
      errorEmitter.emit('permission-error', permissionError);
      
      throw serverError;
    });
    await firebaseUser.reload();
  };

  const signIn = async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = result.user;
    if (firebaseUser) {
        await createUserIfNotExists(firebaseUser.uid, email);
        // onAuthStateChanged will handle fetching the complete user profile
    }
  };
  
  const handleSignInAnonymously = async () => {
    const result = await signInAnonymously(auth);
    const firebaseUser = result.user;
    if(firebaseUser) {
        await createUserIfNotExists(firebaseUser.uid, null);
    }
    // onAuthStateChanged will handle fetching the user profile
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };
  
  const updateUserProfile = async (name: string) => {
    if (auth.currentUser) {
      await updateProfile(auth.currentUser, { displayName: name });
      const userRef = doc(db, 'leaderboard', auth.currentUser.uid);
      const updateData = { name };
      setDoc(userRef, updateData, { merge: true }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: userRef.path,
          operation: 'update',
          requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
        throw serverError;
      });
      setUser(prevUser => prevUser ? { ...prevUser, name } : null);
    }
  };
  
  const updateUserScore = async (points: number) => {
      if (auth.currentUser) {
          const userRef = doc(db, 'leaderboard', auth.currentUser.uid);
          const scoreUpdate = { score: increment(points) };
          setDoc(userRef, scoreUpdate, { merge: true }).catch(async (serverError) => {
              const permissionError = new FirestorePermissionError({
                path: userRef.path,
                operation: 'update',
                requestResourceData: scoreUpdate,
              });
              errorEmitter.emit('permission-error', permissionError);
              throw serverError;
          });
          setUser(prevUser => prevUser ? { ...prevUser, score: prevUser.score + points } : null);
      }
  };

  const value = {
    user,
    loading,
    register,
    signIn,
    signOut: handleSignOut,
    updateUserProfile,
    updateUserScore,
    signInAnonymously: handleSignInAnonymously,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

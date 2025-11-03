
"use client";

import React, { createContext, useContext, ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebase, useUser } from '@/firebase';
import { signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

type UserRole = 'admin' | 'agent';

export interface AppUser {
  id: string; // This will be the Firebase Auth UID
  username: string;
  role: UserRole;
}

interface AuthContextType {
  user: AppUser | null;
  firebaseUser: User | null;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const { auth, firestore } = useFirebase();
  const { user: firebaseUser, isUserLoading: isFirebaseUserLoading } = useUser();
  const [isAppUserLoading, setIsAppUserLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const syncUser = async () => {
      if (isFirebaseUserLoading) {
        return; // Wait for Firebase to determine auth state
      }

      if (firebaseUser) {
        // User is logged in with Firebase. Fetch their role from Firestore.
        setIsAppUserLoading(true);
        const userDocRef = doc(firestore, 'users', firebaseUser.uid);
        try {
          const userDocSnap = await getDoc(userDocRef);
          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            setAppUser({
              id: firebaseUser.uid,
              username: userData.username,
              role: userData.role,
            });
          } else {
            // This case might happen if the user record in Firestore is deleted
            // but the Firebase Auth user still exists. Force a logout.
            console.warn("User document not found in Firestore. Forcing logout.");
            await signOut(auth);
            setAppUser(null);
          }
        } catch (error) {
          console.error("Error fetching user document from Firestore:", error);
          // Could be a permissions error, log out to be safe
          await signOut(auth);
          setAppUser(null);
        } finally {
          setIsAppUserLoading(false);
        }
      } else {
        // No Firebase user, so no app user
        setAppUser(null);
        setIsAppUserLoading(false);
      }
    };

    syncUser();
  }, [firebaseUser, isFirebaseUserLoading, firestore, auth]);

  const logout = async () => {
    try {
      await signOut(auth); // Sign out from Firebase
    } catch (error) {
      console.error("Error signing out from Firebase", error);
    }
    setAppUser(null); // Clear local user state
    router.push('/login');
  };

  const contextValue = {
    user: appUser,
    firebaseUser,
    logout,
    isLoading: isFirebaseUserLoading || isAppUserLoading, // Overall loading is true if either is loading
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

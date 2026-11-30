"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { clearToken, getToken, setToken } from "./auth";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: false,
  logout: async () => {}
});

export function AuthProvider({ children }: { readonly children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Avoid downloading/initializing Firebase Auth & IndexedDB for anonymous visitors
    if (!getToken()) {
      return;
    }

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    setLoading(true);

    Promise.all([import("firebase/auth"), import("./firebase")])
      .then(([{ onAuthStateChanged }, { auth }]) => {
        if (cancelled) return;
        unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          setUser(firebaseUser);
          if (firebaseUser) {
            const token = await firebaseUser.getIdToken();
            setToken(token);
          } else {
            clearToken();
          }
          setLoading(false);
        });
      })
      .catch(() => {
        setLoading(false);
      });

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const logout = async () => {
    try {
      const [{ signOut }, { auth }] = await Promise.all([
        import("firebase/auth"),
        import("./firebase"),
      ]);
      await signOut(auth);
    } finally {
      clearToken();
      setUser(null);
    }
  };

  const value = React.useMemo(() => ({ user, loading, logout }), [user, loading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

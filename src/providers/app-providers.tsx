
"use client";

import { SettingsProvider } from '@/context/settings-context';
import { AuthProvider } from '@/context/auth-context';
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from '@/firebase';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseClientProvider>
      <AuthProvider>
        <SettingsProvider>
          {children}
          <Toaster />
        </SettingsProvider>
      </AuthProvider>
    </FirebaseClientProvider>
  );
}

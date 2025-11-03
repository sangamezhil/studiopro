
"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useAuth } from '@/context/auth-context';
import { useFirebase } from '@/firebase';
import { useSettings } from '@/context/settings-context';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { signInWithEmailAndPassword, getAuth } from 'firebase/auth';
import Link from 'next/link';


export default function LoginPage() {
  const { user: firebaseUser, isUserLoading } = useFirebase();
  const { settings, isSettingsLoading } = useSettings();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const auth = getAuth();

  useEffect(() => {
    const redirect = searchParams.get('redirect');
    if (firebaseUser) {
      router.push((redirect && redirect.startsWith('/')) ? redirect : '/dashboard');
    }
  }, [firebaseUser, router, searchParams]);

  const handleLogin = async () => {
    try {
        const firebaseEmail = `${email}@fintrack.app`;
        await signInWithEmailAndPassword(auth, firebaseEmail, password);
        // AuthProvider will handle the user session and redirect.
    } catch (error: any) {
        let description = "An unexpected error occurred.";
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            description = "Invalid username or password.";
        }
        toast({
            variant: "destructive",
            title: "Login Failed",
            description,
        });
    }
  };

  if (isUserLoading || firebaseUser || isSettingsLoading) {
    return (
       <div className="flex items-center justify-center h-screen bg-background">
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="space-y-2 text-center">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-sm shadow-2xl">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="flex items-center justify-center h-20 w-20">
               {isSettingsLoading ? <Skeleton className="h-20 w-20 rounded-md" /> : (
                <Image 
                    src={settings.companyLogo}
                    alt={`${settings.companyName} Logo`}
                    width={80}
                    height={80}
                    className="rounded-md object-contain"
                />
               )}
            </div>
          </div>
           {isSettingsLoading ? (
            <div className='space-y-2'>
              <Skeleton className="h-8 w-48 mx-auto" />
              <Skeleton className="h-4 w-64 mx-auto" />
            </div>
           ) : (
            <>
              <CardTitle className="text-3xl font-bold">{settings.companyName}</CardTitle>
              <CardDescription>Enter your administrator credentials to access your account</CardDescription>
            </>
           )}
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="admin"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                placeholder="admin"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              />
            </div>
            <Button onClick={handleLogin} className="w-full mt-2">
              Login
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

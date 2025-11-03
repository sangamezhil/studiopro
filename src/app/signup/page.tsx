

'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/context/auth-context';
import { useFirebase } from '@/firebase';
import { useSettings } from '@/context/settings-context';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useRouter, useSearchParams } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { createUser } from '@/lib/data';
import { getDocs, collection } from 'firebase/firestore';

export default function SignupPage() {
  const { user, isLoading } = useAuth();
  const { settings, isSettingsLoading } = useSettings();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { firestore } = useFirebase();
  const [isSignupDisabled, setIsSignupDisabled] = useState(true);
  const [loadingUserCount, setLoadingUserCount] = useState(true);

  useEffect(() => {
    const redirect = searchParams.get('redirect');
    if (user) {
      router.push(
        redirect && redirect.startsWith('/') ? redirect : '/dashboard'
      );
    }
  }, [user, router, searchParams]);

  useEffect(() => {
    // This page is generally not for public use.
    // An admin should create users from the settings panel.
    // We disable this page by default.
    setLoadingUserCount(false);
    setIsSignupDisabled(true);
  }, [firestore]);

  const handleSignup = async () => {
    if (isSignupDisabled) {
      toast({
        variant: 'destructive',
        title: 'Registration Closed',
        description: 'New users must be created by an administrator.',
      });
      return;
    }
    if (!username || !password) {
      toast({
        variant: 'destructive',
        title: 'Signup Failed',
        description: 'Username and password cannot be empty.',
      });
      return;
    }
    createUser(username, password, 'agent')
      .then(() => {
        // Auth state change is handled by the global provider, which will trigger redirect
        toast({
          title: 'Signup Successful!',
          description: 'Redirecting you to the dashboard...',
        });
      })
      .catch((error: any) => {
        let description = 'An unexpected error occurred.';
        if (error.code === 'auth/email-already-in-use') {
          description = 'This username is already taken. Please choose another.';
        } else if (error.code === 'auth/weak-password') {
          description = 'The password must be at least 6 characters long.';
        }
        toast({
          variant: 'destructive',
          title: 'Signup Failed',
          description,
        });
      });
  };

  if (isLoading || user || isSettingsLoading || loadingUserCount) {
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
              {isSettingsLoading ? (
                <Skeleton className="h-20 w-20 rounded-md" />
              ) : (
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
            <div className="space-y-2">
              <Skeleton className="h-8 w-48 mx-auto" />
              <Skeleton className="h-4 w-64 mx-auto" />
            </div>
          ) : (
            <>
              <CardTitle className="text-3xl font-bold">
                Agent Registration
              </CardTitle>
              <CardDescription>
                Registration is currently closed. New agents are created by an administrator.
              </CardDescription>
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
                placeholder="e.g. new_agent"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isSignupDisabled}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSignup()}
                disabled={isSignupDisabled}
              />
            </div>
            <Button onClick={handleSignup} className="w-full mt-2" disabled={isSignupDisabled}>
              Sign Up
            </Button>
            <div className="mt-4 text-center text-sm">
              Already have an account?{' '}
              <Link href="/login" className="underline">
                Login
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

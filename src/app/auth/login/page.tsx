'use client';

import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, Mail, Shield, User, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getDemoStore, INITIAL_PROFILES } from '@/lib/store/demo-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/student';

  const [email, setEmail] = useState('');
  const [magicSent, setMagicSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // 1. Google OAuth Sign-in
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const supabase = createClient();
      if (!supabase) {
        // Fallback for demo when Supabase credentials are not yet entered in .env
        const demoUser = INITIAL_PROFILES[1]; // Rohan Sharma
        getDemoStore().setCurrentUser(demoUser);
        router.push(nextUrl);
        return;
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextUrl)}`,
        },
      });

      if (error) throw error;
    } catch (err: unknown) {
      const e = err as Error;
      setAuthError(e.message || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  // 2. Email Magic Link
  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setAuthError(null);
    try {
      const supabase = createClient();
      if (!supabase) {
        // Demo fallback
        const existing = INITIAL_PROFILES.find((p) => p.email.toLowerCase() === email.toLowerCase());
        const userToSet = existing || {
          id: `student-${Date.now()}`,
          email,
          full_name: email.split('@')[0],
          role: 'student' as const,
          monthly_fee: 800,
          created_at: new Date().toISOString(),
        };
        getDemoStore().setCurrentUser(userToSet);
        router.push(nextUrl);
        return;
      }

      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextUrl)}`,
        },
      });

      if (error) throw error;
      setMagicSent(true);
    } catch (err: unknown) {
      const e = err as Error;
      setAuthError(e.message || 'Failed to send magic link');
    } finally {
      setLoading(false);
    }
  };

  // Quick 1-click login for testing
  const handleQuickLogin = (profileId: string) => {
    const profile = INITIAL_PROFILES.find((p) => p.id === profileId);
    if (profile) {
      getDemoStore().setCurrentUser(profile);
      if (profile.role === 'admin' && nextUrl === '/student') {
        router.push('/admin');
      } else {
        router.push(nextUrl);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <Link href="/" className="w-12 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30">
            <BookOpen className="w-6 h-6" />
          </Link>
        </div>
        <h2 className="mt-4 text-center text-2xl font-black text-gray-900 tracking-tight">
          Sign In to QuietStudy Library
        </h2>
        <p className="mt-1 text-center text-xs text-gray-500">
          Required to verify desk reservations and track study sessions.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="shadow-lg border-gray-200">
          <CardContent className="p-6 sm:p-8 space-y-6">
            {authError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                {authError}
              </div>
            )}

            {/* Google OAuth Button */}
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 border-gray-300 hover:bg-gray-50 font-semibold text-gray-700 shadow-xs"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.19 0 10.04 0 12s.45 3.81 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
              Continue with Google OAuth
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-400 font-semibold">Or Magic Link</span>
              </div>
            </div>

            {/* Email Magic Link Form */}
            {magicSent ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-emerald-950 text-sm">Magic Link Sent!</h4>
                <p className="text-xs text-emerald-800">
                  Check your inbox at <strong>{email}</strong> for the instant login link.
                </p>
              </div>
            ) : (
              <form onSubmit={handleMagicLink} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Email Address:
                  </label>
                  <Input
                    type="email"
                    placeholder="student@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <Button variant="primary" type="submit" disabled={loading} className="w-full font-bold">
                  Send Magic Link
                </Button>
              </form>
            )}

            {/* Instant Demo Role Switcher */}
            <div className="pt-4 border-t border-gray-100">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2 text-center">
                Instant 1-Click Evaluation Logins:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin-01')}
                  className="p-2 rounded-lg border border-blue-200 bg-blue-50/60 hover:bg-blue-100 text-left text-xs transition"
                >
                  <div className="font-bold text-blue-900 flex items-center gap-1">
                    <Shield className="w-3 h-3 text-blue-600" /> Admin
                  </div>
                  <div className="text-[10px] text-blue-700 truncate">Dr. Sunita Rao</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('student-01')}
                  className="p-2 rounded-lg border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100 text-left text-xs transition"
                >
                  <div className="font-bold text-emerald-900 flex items-center gap-1">
                    <User className="w-3 h-3 text-emerald-600" /> Student
                  </div>
                  <div className="text-[10px] text-emerald-700 truncate">Rohan Sharma</div>
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
          Loading QuietStudy login...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

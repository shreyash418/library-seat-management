'use client';

import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen,
  Mail,
  Shield,
  User,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Lock,
  UserPlus,
  LogIn,
  Phone,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getDemoStore, INITIAL_PROFILES } from '@/lib/store/demo-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/student';

  // Tabs: 'signin' | 'register'
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');

  // Sign in states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register states
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [magicSent, setMagicSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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

  // 2. Sign In With Credentials
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setAuthError(null);
    try {
      const supabase = createClient();
      if (supabase && password) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;

        // Check if admin
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();

        if (profile?.role === 'admin' && nextUrl === '/student') {
          router.push('/admin');
        } else {
          router.push(nextUrl);
        }
        return;
      }

      // Demo Store fallback
      const store = getDemoStore();
      const res = store.loginWithCredentials(email);
      if (res.success && res.profile) {
        if (res.profile.role === 'admin' && nextUrl === '/student') {
          router.push('/admin');
        } else {
          router.push(nextUrl);
        }
      } else if (!res.success) {
        setAuthError(res.error || 'Failed to sign in');
      }
    } catch (err: unknown) {
      const e = err as Error;
      setAuthError(e.message || 'Failed to sign in');
    } finally {
      setLoading(false);
    }
  };

  // 3. Register New Student
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regEmail || !regFullName) return;

    setLoading(true);
    setAuthError(null);
    try {
      const supabase = createClient();
      if (supabase && regPassword) {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: regEmail,
          password: regPassword,
          options: {
            data: {
              full_name: regFullName,
              phone: regPhone,
              role: 'student',
            },
          },
        });

        if (authError) throw authError;

        if (authData.user) {
          // Insert profile into public.profiles
          await supabase.from('profiles').insert({
            id: authData.user.id,
            email: regEmail,
            full_name: regFullName,
            role: 'student',
            phone: regPhone,
            monthly_fee: 800,
          });
        }
      }

      // Also register in local/demo store for immediate seamless access
      const store = getDemoStore();
      const enrollRes = store.enrollStudent({
        full_name: regFullName,
        email: regEmail,
        phone: regPhone,
        monthly_fee: 800,
      });

      if (!enrollRes.success && enrollRes.error) {
        throw new Error(enrollRes.error);
      }

      if (enrollRes.profile) {
        store.setCurrentUser(enrollRes.profile);
      }

      setSuccessMessage('Registration successful! Redirecting to student portal...');
      setTimeout(() => {
        router.push(nextUrl);
      }, 1000);
    } catch (err: unknown) {
      const e = err as Error;
      setAuthError(e.message || 'Failed to register account');
    } finally {
      setLoading(false);
    }
  };

  // 4. Email Magic Link
  const handleMagicLink = async () => {
    if (!email) {
      setAuthError('Please enter your email above first');
      return;
    }

    setLoading(true);
    setAuthError(null);
    try {
      const supabase = createClient();
      if (!supabase) {
        const store = getDemoStore();
        store.loginWithCredentials(email);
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

  // Quick 1-click evaluation logins
  const handleQuickLogin = (profileId: string) => {
    const profile = INITIAL_PROFILES.find((p) => p.id === profileId);
    if (profile) {
      getDemoStore().setCurrentUser(profile);
      if (profile.role === 'admin' && (nextUrl === '/student' || nextUrl === '/')) {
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
          <Link
            href="/"
            className="w-12 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30"
          >
            <BookOpen className="w-6 h-6" />
          </Link>
        </div>
        <h2 className="mt-4 text-center text-2xl font-black text-gray-900 tracking-tight">
          QuietStudy Library Portal
        </h2>
        <p className="mt-1 text-center text-xs text-gray-500">
          Admin Management &amp; Student Self-Service System
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="shadow-lg border-gray-200">
          {/* Top Auth Mode Tabs */}
          <div className="flex border-b border-gray-200 bg-gray-50/70 p-1.5 rounded-t-xl gap-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                setAuthError(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition ${
                authMode === 'signin'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-600" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition ${
                authMode === 'register'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
              Register Student
            </button>
          </div>

          <CardContent className="p-6 sm:p-8 space-y-6">
            {authError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                {authError}
              </div>
            )}

            {successMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                {successMessage}
              </div>
            )}

            {/* TAB 1: SIGN IN */}
            {authMode === 'signin' && (
              <div className="space-y-5">
                <form onSubmit={handleSignIn} className="space-y-3.5">
                  <div>
                    <label className="text-xs font-semibold text-gray-700 block mb-1">
                      Email Address:
                    </label>
                    <Input
                      type="email"
                      placeholder="admin@quietstudy.com or student@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-gray-700">Password:</label>
                      <button
                        type="button"
                        onClick={handleMagicLink}
                        className="text-[11px] text-emerald-600 hover:underline font-medium"
                      >
                        Send Magic Link instead?
                      </button>
                    </div>
                    <Input
                      type="password"
                      placeholder="Enter password (optional for demo)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>

                  <Button
                    variant="primary"
                    type="submit"
                    disabled={loading}
                    className="w-full font-bold shadow-md shadow-emerald-600/20"
                  >
                    {loading ? 'Authenticating...' : 'Sign In'}
                  </Button>
                </form>

                {magicSent && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 text-center">
                    Magic link sent! Check your email inbox.
                  </div>
                )}

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-400 font-semibold">Or Social Auth</span>
                  </div>
                </div>

                {/* Google OAuth Button */}
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2.5 border-gray-300 hover:bg-gray-50 font-semibold text-gray-700 shadow-xs text-xs"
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
              </div>
            )}

            {/* TAB 2: REGISTER NEW STUDENT */}
            {authMode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Student Full Name:
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. Vikram Malhotra"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Email Address:
                  </label>
                  <Input
                    type="email"
                    placeholder="vikram@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Phone Number:
                  </label>
                  <Input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Create Password:
                  </label>
                  <Input
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                  />
                </div>

                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-900 leading-relaxed">
                  Enrolling sets up your personal study streak tracker, desk allocation permissions, and monthly fee card.
                </div>

                <Button
                  variant="primary"
                  type="submit"
                  disabled={loading}
                  className="w-full font-bold shadow-md shadow-emerald-600/20"
                >
                  {loading ? 'Creating Student Profile...' : 'Complete Registration'}
                </Button>
              </form>
            )}

            {/* 1-Click Evaluation Logins */}
            <div className="pt-4 border-t border-gray-100">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2 text-center">
                Instant 1-Click Test Logins:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin-01')}
                  className="p-2.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-left text-xs transition cursor-pointer"
                >
                  <div className="font-bold text-blue-900 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-blue-600" /> Admin
                  </div>
                  <div className="text-[10px] text-blue-700 truncate mt-0.5">Dr. Sunita Rao</div>
                  <div className="text-[9px] text-blue-600 font-mono mt-0.5">&rarr; Opens /admin</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('student-01')}
                  className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-left text-xs transition cursor-pointer"
                >
                  <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-emerald-600" /> Student
                  </div>
                  <div className="text-[10px] text-emerald-700 truncate mt-0.5">Rohan Sharma</div>
                  <div className="text-[9px] text-emerald-600 font-mono mt-0.5">&rarr; Opens /student</div>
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

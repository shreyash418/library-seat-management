'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BookOpen, QrCode, Shield, User, ChevronDown, Check, LogOut, ArrowRight, Sparkles } from 'lucide-react';
import { getDemoStore, subscribeToStore } from '@/lib/store/demo-store';
import { Profile, Seat } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import { QRScannerModal } from './qr-scanner-modal';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeSeat, setActiveSeat] = useState<Seat | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSupabaseAuth, setIsSupabaseAuth] = useState(false);
  const userMenuContainerRef = useRef<HTMLDivElement>(null);

  // Close profile dropdown when clicking anywhere outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (
        userMenuContainerRef.current &&
        !userMenuContainerRef.current.contains(event.target as Node)
      ) {
        setIsUserMenuOpen(false);
      }
    }
    if (isUserMenuOpen) {
      document.addEventListener('pointerdown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
    };
  }, [isUserMenuOpen]);

  useEffect(() => {
    const store = getDemoStore();

    const update = async () => {
      // 1. Check real Supabase authentication first
      const supabase = createClient();
      if (supabase) {
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (user) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', user.id)
              .maybeSingle();

            if (profile) {
              setCurrentUser(profile);
              setIsSupabaseAuth(true);

              // Check if user holds an active seat in Supabase
              const { data: seatsData } = await supabase.from('seats').select('*');
              if (seatsData) {
                const foundSeat = seatsData.find(
                  (s: Seat) => s.current_user_id === user.id && (s.status === 'occupied' || s.status === 'break')
                );
                setActiveSeat(foundSeat || null);
              }
              return;
            }
          }
        } catch (err) {
          console.warn('Supabase auth query failed:', err);
        }
      }

      // 2. Fallback to local demo store
      setIsSupabaseAuth(false);
      const data = store.getData();
      const user = store.getCurrentUser();
      setCurrentUser(user);
      setProfiles(data.profiles);

      if (user) {
        const foundSeat = data.seats.find(
          (s) => s.current_user_id === user.id && (s.status === 'occupied' || s.status === 'break')
        );
        setActiveSeat(foundSeat || null);
      } else {
        setActiveSeat(null);
      }
    };

    update();
    const unsubscribe = subscribeToStore(update);
    return () => unsubscribe();
  }, []);

  const handleSelectUser = (user: Profile) => {
    getDemoStore().setCurrentUser(user);
    setIsUserMenuOpen(false);
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('quietstudy_current_user_v1');
      localStorage.removeItem('quietstudy_current_user_v3');
    }
    getDemoStore().setCurrentUser(null);
    setIsUserMenuOpen(false);
    window.location.href = '/auth/login';
  };

  const navLinks = [
    { href: '/', label: 'Live Seat Map' },
    { href: '/student', label: 'Student Dashboard' },
    { href: '/admin', label: 'Admin Portal' },
  ];

  return (
    <>
      <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Brand */}
            <div className="flex items-center gap-6">
              <Link href="/" className="flex items-center gap-2.5 group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-extrabold text-gray-900 tracking-tight leading-tight flex items-center gap-1.5">
                    QuietStudy
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded uppercase">
                      Free-Tier
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-500">Seat &amp; Fee Management</div>
                </div>
              </Link>

              {/* Navigation Tabs */}
              <div className="hidden md:flex items-center gap-1">
                {navLinks.map((link) => {
                  const isActive = pathname === link.href;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 font-semibold'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Right: Actions & User Switcher */}
            <div className="flex items-center gap-3">
              {/* Active Seat Shortcut Pill (if user currently has a seat) */}
              {activeSeat && (
                <Link
                  href={`/seat/${activeSeat.id}?token=${activeSeat.qr_token}`}
                  className="hidden sm:inline-flex items-center gap-2 px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-full border border-amber-200 text-xs font-semibold animate-pulse transition"
                  title="Click to view break & checkout controls"
                >
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  <span>
                    Seated at {activeSeat.seat_number} ({activeSeat.status.toUpperCase()})
                  </span>
                </Link>
              )}

              {/* Quick Scan Physical QR Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsScannerOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 border-emerald-300 text-emerald-800 bg-emerald-50/50 hover:bg-emerald-100 text-xs cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-emerald-600" />
                Scan QR Code
              </Button>

              {/* User Account / Role Menu */}
              <div className="relative" ref={userMenuContainerRef}>
                {currentUser ? (
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-gray-200 hover:border-gray-300 bg-white shadow-xs text-xs font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                  >
                    <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-700 font-bold text-[11px]">
                      {currentUser?.role === 'admin' ? (
                        <Shield className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                    </div>
                    <div className="text-left hidden lg:block">
                      <div className="font-semibold text-gray-900 text-xs truncate max-w-[130px]">
                        {currentUser?.full_name || currentUser?.email}
                      </div>
                    </div>
                    <Badge
                      variant={currentUser?.role === 'admin' ? 'default' : 'vacant'}
                      className="text-[10px] py-0 px-1.5"
                    >
                      {currentUser?.role?.toUpperCase() || 'STUDENT'}
                    </Badge>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                  </button>
                ) : (
                  <Link
                    href="/auth/login"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs text-xs font-semibold transition"
                  >
                    <User className="w-3.5 h-3.5" />
                    Sign In
                  </Link>
                )}

                {/* Dropdown Menu */}
                {isUserMenuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-gray-200 py-2 z-50 animate-in fade-in zoom-in-95"
                  >
                    {isSupabaseAuth ? (
                      // Real Authenticated Supabase User Menu
                      <div className="p-3 space-y-3">
                        <div className="flex items-start gap-2.5 pb-2 border-b border-gray-100">
                          <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-800 font-bold shrink-0">
                            {currentUser?.role === 'admin' ? (
                              <Shield className="w-4 h-4 text-blue-600" />
                            ) : (
                              <User className="w-4 h-4 text-emerald-600" />
                            )}
                          </div>
                          <div className="truncate flex-1">
                            <div className="font-bold text-gray-900 text-xs truncate">
                              {currentUser?.full_name}
                            </div>
                            <div className="text-[11px] text-gray-500 truncate">{currentUser?.email}</div>
                            <div className="mt-1">
                              <Badge
                                variant={currentUser?.role === 'admin' ? 'default' : 'vacant'}
                                className="text-[9px] py-0 px-1.5 font-bold"
                              >
                                {currentUser?.role?.toUpperCase()} ACCOUNT
                              </Badge>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1">
                          {currentUser?.role === 'admin' && (
                            <Link
                              href="/admin"
                              onClick={() => setIsUserMenuOpen(false)}
                              className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-blue-900 bg-blue-50/70 hover:bg-blue-100 rounded-lg transition"
                            >
                              <span>Admin Portal</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                          <Link
                            href="/student"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition"
                          >
                            <span>Student Dashboard</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>

                        <div className="pt-2 border-t border-gray-100">
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition font-semibold cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            Sign Out
                          </button>
                        </div>
                      </div>
                    ) : (
                      // Demo Evaluation Switcher
                      <>
                        <div className="px-3 py-1.5 border-b border-gray-100">
                          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                            Demo Mode: Switch User
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Test admin vs student perspectives:
                          </p>
                        </div>

                        <div className="max-h-60 overflow-y-auto py-1">
                          {profiles.map((p) => {
                            const isSelected = p.id === currentUser?.id;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => handleSelectUser(p)}
                                className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs hover:bg-gray-50 transition cursor-pointer ${
                                  isSelected ? 'bg-emerald-50/60 font-semibold text-emerald-950' : 'text-gray-700'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  {p.role === 'admin' ? (
                                    <Shield className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                  ) : (
                                    <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  )}
                                  <div className="truncate">
                                    <div>{p.full_name}</div>
                                    <div className="text-[10px] text-gray-400">{p.email}</div>
                                  </div>
                                </div>
                                {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>

                        <div className="pt-1.5 border-t border-gray-100 px-3">
                          <Link
                            href="/auth/login"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-emerald-700 hover:text-emerald-900 font-semibold rounded-lg hover:bg-emerald-50 transition"
                          >
                            <User className="w-3 h-3" />
                            Sign In with Real Account
                          </Link>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="flex md:hidden border-t border-gray-100 bg-gray-50/80 px-4 py-2 gap-2 overflow-x-auto">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                  isActive ? 'bg-emerald-600 text-white font-semibold' : 'text-gray-600 hover:bg-gray-200'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <button
            onClick={() => setIsScannerOpen(true)}
            className="px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap bg-emerald-100 text-emerald-800 flex items-center gap-1 cursor-pointer"
          >
            <QrCode className="w-3 h-3" />
            Scan QR
          </button>
        </div>
      </nav>

      {/* QR Code Scanner Simulation Modal */}
      <QRScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
    </>
  );
}

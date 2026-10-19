'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { QrCode, Shield, User, ChevronDown, Check, LogOut, ArrowRight } from 'lucide-react';
import { getDemoStore, subscribeToStore } from '@/lib/store/demo-store';
import { Profile, Seat } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import { QRScannerModal } from './qr-scanner-modal';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

/** Crisp "Q" letter logo — vector-clean, no blur */
function QLogoMark({ size = 40 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-400 flex items-center justify-center shadow-md shadow-emerald-500/25 group-hover:scale-105 transition-transform shrink-0"
    >
      <span
        style={{ fontSize: Math.round(size * 0.55), lineHeight: 1, fontWeight: 900 }}
        className="text-white font-black tracking-tighter select-none"
      >
        Q
      </span>
    </div>
  );
}

/** Skeleton shimmer for auth loading state */
function NavSkeleton() {
  return (
    <div className="flex items-center gap-2 animate-pulse">
      <div className="w-24 h-6 bg-gray-200 rounded-lg" />
      <div className="w-6 h-6 bg-gray-200 rounded-full" />
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeSeat, setActiveSeat] = useState<Seat | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSupabaseAuth, setIsSupabaseAuth] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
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
              setIsAuthLoading(false);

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
      setIsAuthLoading(false);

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

  const isAdmin = currentUser?.role === 'admin';

  // Role-filtered nav links — Admin Portal only visible to admins
  const navLinks = [
    { href: '/', label: 'Live Seat Map' },
    { href: '/student', label: 'My Dashboard' },
    ...(isAdmin ? [{ href: '/admin', label: 'Admin Portal', adminOnly: true }] : []),
  ];

  return (
    <>
      <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Brand + Nav Links */}
            <div className="flex items-center gap-5">
              <Link href="/" className="flex items-center gap-2.5 group shrink-0">
                <QLogoMark size={38} />
                <div className="hidden sm:block">
                  <div className="font-extrabold text-gray-900 tracking-tight leading-tight flex items-center gap-1.5 text-[15px]">
                    QuietStudy
                    <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                      Library
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 font-medium">Seat &amp; Fee Management</div>
                </div>
              </Link>

              {/* Desktop Navigation Tabs */}
              {!isAuthLoading && (
                <div className="hidden md:flex items-center gap-0.5 p-0.5 bg-gray-100/70 rounded-xl">
                  {navLinks.map((link) => {
                    const isActive = pathname === link.href;
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          isActive
                            ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-gray-200'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
                        }${link.adminOnly ? ' text-blue-700' : ''}`}
                      >
                        {link.adminOnly && (
                          <Shield className="w-3 h-3 inline mr-1 text-blue-500" />
                        )}
                        {link.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Active Seat Shortcut Pill */}
              {activeSeat && (
                <Link
                  href={`/seat/${activeSeat.id}?token=${activeSeat.qr_token}`}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-full border border-amber-200 text-xs font-semibold transition"
                  title="Click to view break & checkout controls"
                >
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                  </span>
                  {activeSeat.seat_number} · {activeSeat.status.toUpperCase()}
                </Link>
              )}

              {/* Scan QR Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsScannerOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 border-emerald-200 text-emerald-700 bg-emerald-50/60 hover:bg-emerald-100 text-xs cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden lg:inline">Scan QR</span>
              </Button>

              {/* User Account Menu */}
              <div className="relative" ref={userMenuContainerRef}>
                {isAuthLoading ? (
                  <NavSkeleton />
                ) : currentUser ? (
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 rounded-xl border border-gray-200 hover:border-gray-300 bg-white shadow-xs text-xs font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                  >
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${isAdmin ? 'bg-blue-50' : 'bg-emerald-50'}`}>
                      {isAdmin ? (
                        <Shield className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                    </div>
                    <div className="text-left hidden lg:block max-w-[110px]">
                      <div className="font-semibold text-gray-900 text-xs truncate">
                        {currentUser?.full_name?.split(' ')[0] || currentUser?.email?.split('@')[0]}
                      </div>
                    </div>
                    <Badge
                      variant={isAdmin ? 'default' : 'vacant'}
                      className="text-[9px] py-0 px-1.5 hidden sm:inline-flex"
                    >
                      {currentUser?.role?.toUpperCase() || 'STUDENT'}
                    </Badge>
                    <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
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
                {isUserMenuOpen && currentUser && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 z-50">
                    {isSupabaseAuth ? (
                      // Real Supabase Auth Menu
                      <div className="p-3 space-y-3">
                        <div className="flex items-start gap-2.5 pb-3 border-b border-gray-100">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shrink-0 ${isAdmin ? 'bg-blue-50' : 'bg-emerald-50'}`}>
                            {isAdmin ? (
                              <Shield className="w-4.5 h-4.5 text-blue-600" />
                            ) : (
                              <User className="w-4.5 h-4.5 text-emerald-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-gray-900 text-sm truncate">
                              {currentUser?.full_name}
                            </div>
                            <div className="text-[11px] text-gray-500 truncate">{currentUser?.email}</div>
                            <Badge
                              variant={isAdmin ? 'default' : 'vacant'}
                              className="text-[9px] py-0 px-1.5 font-bold mt-1"
                            >
                              {currentUser?.role?.toUpperCase()} ACCOUNT
                            </Badge>
                          </div>
                        </div>

                        <div className="space-y-1">
                          {isAdmin && (
                            <Link
                              href="/admin"
                              onClick={() => setIsUserMenuOpen(false)}
                              className="flex items-center justify-between px-3 py-2.5 text-xs font-semibold text-blue-900 bg-blue-50/70 hover:bg-blue-100 rounded-xl transition"
                            >
                              <span className="flex items-center gap-1.5">
                                <Shield className="w-3.5 h-3.5 text-blue-600" />
                                Admin Portal
                              </span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                          <Link
                            href="/student"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center justify-between px-3 py-2.5 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-xl transition"
                          >
                            <span className="flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-gray-500" />
                              My Dashboard
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
                          </Link>
                        </div>

                        <div className="pt-2 border-t border-gray-100">
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition font-semibold cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            Sign Out
                          </button>
                        </div>
                      </div>
                    ) : (
                      // Demo User Switcher
                      <>
                        <div className="px-3 py-2 border-b border-gray-100">
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                            Demo Mode — Switch Account
                          </p>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            Test different user perspectives:
                          </p>
                        </div>

                        <div className="max-h-56 overflow-y-auto py-1">
                          {profiles.length === 0 ? (
                            <p className="text-xs text-gray-400 text-center py-4">No demo profiles yet.</p>
                          ) : (
                            profiles.map((p) => {
                              const isSelected = p.id === currentUser?.id;
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => handleSelectUser(p)}
                                  className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs hover:bg-gray-50 transition cursor-pointer ${
                                    isSelected ? 'bg-emerald-50/70 font-semibold text-emerald-950' : 'text-gray-700'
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
                            })
                          )}
                        </div>

                        <div className="pt-1.5 border-t border-gray-100 px-3">
                          <Link
                            href="/auth/login"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs text-emerald-700 hover:text-emerald-900 font-semibold rounded-xl hover:bg-emerald-50 transition"
                          >
                            <User className="w-3 h-3" />
                            Sign In with Real Account
                          </Link>
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition font-medium cursor-pointer mt-1"
                          >
                            <LogOut className="w-3 h-3" />
                            Sign Out &amp; Clear Session
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <div className="flex md:hidden border-t border-gray-100 bg-gray-50/90 px-3 py-1.5 gap-1.5 overflow-x-auto scrollbar-none">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition ${
                  isActive ? 'bg-emerald-600 text-white' : 'text-gray-600 hover:bg-gray-200'
                }${link.adminOnly ? ' text-blue-700 bg-blue-50' : ''}`}
              >
                {link.label}
              </Link>
            );
          })}
          <button
            onClick={() => setIsScannerOpen(true)}
            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap bg-emerald-100 text-emerald-800 flex items-center gap-1 cursor-pointer ml-auto shrink-0"
          >
            <QrCode className="w-3 h-3" />
            Scan
          </button>
        </div>
      </nav>

      <QRScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
    </>
  );
}

'use client';

import { Suspense, use, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Clock,
  Coffee,
  LogOut,
  AlertCircle,
  Play,
  QrCode,
  ArrowLeft,
  Mail,
  UserCheck,
  ShieldCheck,
  Building,
} from 'lucide-react';
import { getDemoStore, subscribeToStore } from '@/lib/store/demo-store';
import { Seat, Profile } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { QRCodeDisplay } from '@/components/qr-code-display';

interface SeatPageProps {
  params: Promise<{ seatId: string }>;
}

function SeatPageContent({ params }: SeatPageProps) {
  const resolvedParams = use(params);
  const seatId = decodeURIComponent(resolvedParams.seatId);
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');

  const [seat, setSeat] = useState<Seat | null>(null);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [breakRemainingMinutes, setBreakRemainingMinutes] = useState<number>(30);
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(0);

  // Sync store state
  useEffect(() => {
    const store = getDemoStore();
    const sync = async () => {
      const supabase = createClient();
      if (supabase) {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
            if (profile) setCurrentUser(profile);
          } else {
            setCurrentUser(store.getCurrentUser());
          }

          const { data: dbSeats } = await supabase.from('seats').select('*');
          if (dbSeats && dbSeats.length > 0) {
            const targetSeat = dbSeats.find(
              (s: Seat) => s.id.toLowerCase() === seatId.toLowerCase() || s.seat_number.toLowerCase() === seatId.toLowerCase()
            );
            if (targetSeat) {
              setSeat(targetSeat);
              return;
            }
          }
        } catch (err) {
          console.warn('Failed to sync seat from Supabase:', err);
        }
      }

      const data = store.getData();
      const current = store.getCurrentUser();
      setCurrentUser(current);

      const targetSeat = data.seats.find(
        (s) => s.id.toLowerCase() === seatId.toLowerCase() || s.seat_number.toLowerCase() === seatId.toLowerCase()
      );
      setSeat(targetSeat || null);
    };

    sync();
    const unsub = subscribeToStore(sync);
    return () => unsub();
  }, [seatId]);

  // Break Countdown & Elapsed Timer
  useEffect(() => {
    if (!seat) return;

    const interval = setInterval(() => {
      if (seat.status === 'break' && seat.break_started_at) {
        const breakStart = new Date(seat.break_started_at).getTime();
        const now = Date.now();
        const diffMinutes = Math.floor((now - breakStart) / 60000);
        setBreakRemainingMinutes(Math.max(0, 30 - diffMinutes));
      }

      if (seat.session_started_at) {
        const sessionStart = new Date(seat.session_started_at).getTime();
        const now = Date.now();
        setElapsedMinutes(Math.max(1, Math.floor((now - sessionStart) / 60000)));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [seat]);

  // Check In handler
  const handleCheckIn = async () => {
    if (!seat || !currentUser) return;
    setActionLoading(true);

    try {
      const supabase = createClient();
      if (supabase) {
        try {
          const { data } = await supabase.rpc('check_in_seat', {
            p_seat_id: seat.id,
            p_user_id: currentUser.id,
            p_qr_token: token || null,
          });
          if (data && data.success) {
            setSeat((prev) =>
              prev
                ? {
                    ...prev,
                    status: 'occupied',
                    current_user_id: currentUser.id,
                    current_user_name: currentUser.full_name,
                    current_user_email: currentUser.email,
                    session_started_at: new Date().toISOString(),
                  }
                : null
            );
          }
        } catch (err) {
          console.warn('RPC check_in_seat error, falling back:', err);
        }
      }

      const store = getDemoStore();
      const res = store.checkInSeat(seat.id, currentUser.id, token || undefined);

      if (res.success) {
        try {
          confetti({
            particleCount: 80,
            spread: 60,
            origin: { y: 0.6 },
          });
        } catch {
          // Ignore
        }

        // Send check-in confirmation email via API
        try {
          setEmailStatus('Sending confirmation email...');
          const emailRes = await fetch('/api/email/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'check_in',
              payload: {
                toEmail: currentUser.email,
                studentName: currentUser.full_name,
                seatNumber: seat.seat_number,
                checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                zone: seat.zone,
              },
            }),
          });
          const emailData = await emailRes.json();
          if (emailData.success) {
            setEmailStatus(emailData.simulated ? 'Email simulated (Gmail credentials optional)' : 'Check-in email sent to ' + currentUser.email);
          }
        } catch {
          setEmailStatus('Email dispatcher offline');
        }
      } else {
        setEmailStatus(res.error || 'Check-in failed');
      }
    } finally {
      setActionLoading(false);
    }
  };

  // Step Out / Break
  const handleStepOut = async () => {
    if (!seat || !currentUser) return;
    setActionLoading(true);
    try {
      const supabase = createClient();
      if (supabase) {
        try {
          await supabase.rpc('step_out_seat', {
            p_seat_id: seat.id,
            p_user_id: currentUser.id,
          });
        } catch (err) {
          console.warn('RPC step_out_seat error:', err);
        }
      }
      const store = getDemoStore();
      store.stepOutSeat(seat.id, currentUser.id);
      setSeat((prev) => prev ? { ...prev, status: 'break', break_started_at: new Date().toISOString() } : null);
    } finally {
      setActionLoading(false);
    }
  };

  // Resume Session
  const handleResume = async () => {
    if (!seat || !currentUser) return;
    setActionLoading(true);
    try {
      const supabase = createClient();
      if (supabase) {
        try {
          await supabase.rpc('resume_seat', {
            p_seat_id: seat.id,
            p_user_id: currentUser.id,
          });
        } catch (err) {
          console.warn('RPC resume_seat error:', err);
        }
      }
      const store = getDemoStore();
      store.resumeSeat(seat.id, currentUser.id);
      setSeat((prev) => prev ? { ...prev, status: 'occupied', break_started_at: null } : null);
    } finally {
      setActionLoading(false);
    }
  };

  // Check Out
  const handleCheckOut = async () => {
    if (!seat || !currentUser) return;
    setActionLoading(true);
    try {
      const supabase = createClient();
      if (supabase) {
        try {
          await supabase.rpc('check_out_seat', {
            p_seat_id: seat.id,
            p_user_id: currentUser.id,
            p_is_admin: currentUser.role === 'admin',
          });
        } catch (err) {
          console.warn('RPC check_out_seat error:', err);
        }
      }
      const store = getDemoStore();
      store.checkOutSeat(seat.id, currentUser.id, currentUser.role === 'admin');
      setSeat((prev) => prev ? { ...prev, status: 'vacant', current_user_id: null, current_user_name: null, current_user_email: null, session_started_at: null, break_started_at: null } : null);
    } finally {
      setActionLoading(false);
    }
  };

  if (!seat) {
    return (
      <div className="max-w-md mx-auto my-16 px-4 text-center">
        <Alert variant="error" title="Seat Not Found">
          Desk ID &quot;{seatId}&quot; does not match any registered desk in the library system.
        </Alert>
        <div className="mt-6">
          <Link href="/">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Live Seat Map
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isCurrentOccupant = currentUser && seat.current_user_id === currentUser.id;
  const isOccupiedByOther = (seat.status === 'occupied' || seat.status === 'break') && !isCurrentOccupant;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-gray-50 to-gray-100 py-10 px-4 sm:px-6">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Breadcrumb / Back */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <Link href="/" className="inline-flex items-center gap-1.5 hover:text-gray-900 transition font-medium">
            <ArrowLeft className="w-3.5 h-3.5" />
            Library Floor Plan
          </Link>
          <span className="flex items-center gap-1 font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-gray-200">
            <QrCode className="w-3 h-3 text-emerald-600" />
            TOKEN: {token ? token.substring(0, 14) + '...' : 'Verified Desk'}
          </span>
        </div>

        {/* Header Card */}
        <Card className="border-t-4 border-t-emerald-600 shadow-md">
          <CardHeader className="text-center pb-2">
            <div className="flex justify-center mb-2">
              <Badge
                variant={seat.status}
                className="text-xs uppercase px-3 py-1 tracking-wider font-bold"
              >
                {seat.status}
              </Badge>
            </div>
            <CardTitle className="text-3xl font-extrabold text-gray-900">
              {seat.seat_number}
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm flex items-center justify-center gap-1.5 text-gray-600 mt-1">
              <Building className="w-3.5 h-3.5 text-gray-400" />
              {seat.zone}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 pt-4">
            {/* SCENARIO 1: DESK UNDER MAINTENANCE */}
            {seat.status === 'maintenance' && (
              <div className="space-y-4">
                <Alert variant="warning" title="Desk Under Maintenance">
                  This desk is currently marked out of order for electrical / maintenance work. Please choose an alternative vacant desk.
                </Alert>
                <Link href="/" className="block">
                  <Button variant="outline" className="w-full">
                    View Available Desks
                  </Button>
                </Link>
              </div>
            )}

            {/* SCENARIO 2: OCCUPIED BY ANOTHER USER */}
            {isOccupiedByOther && (
              <div className="space-y-4">
                <Alert variant="error" title="Seat Already Occupied">
                  Seat is already occupied. Please pick a vacant desk.
                </Alert>

                <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between text-rose-900">
                    <span className="font-semibold">Current Occupant:</span>
                    <span className="font-bold">{seat.current_user_name || 'Enrolled Student'}</span>
                  </div>
                  <div className="flex items-center justify-between text-rose-800">
                    <span>Session Status:</span>
                    <span className="font-semibold uppercase">{seat.status}</span>
                  </div>
                  {seat.session_started_at && (
                    <div className="flex items-center justify-between text-rose-800">
                      <span>Checked In At:</span>
                      <span>{new Date(seat.session_started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <Link href="/" className="block">
                    <Button variant="primary" className="w-full">
                      Find Vacant Desks on Map
                    </Button>
                  </Link>
                </div>
              </div>
            )}

            {/* SCENARIO 3: VACANT DESK -> ATOMIC CHECK-IN FLOW */}
            {seat.status === 'vacant' && (
              <div className="space-y-5 text-center">
                <div className="p-6 bg-emerald-50/80 border border-emerald-200 rounded-2xl">
                  <div className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-md shadow-emerald-600/30">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-lg font-bold text-emerald-950">This Desk is Vacant!</h4>
                  <p className="text-xs text-emerald-800 mt-1 max-w-sm mx-auto">
                    Scanning this desk verifies physical presence. Click below to lock this desk and start your study session.
                  </p>
                </div>

                {/* User Info confirmation or Sign In prompt */}
                {currentUser ? (
                  currentUser.status === 'disabled' || currentUser.status === 'closed' ? (
                    <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-900 text-left space-y-2">
                      <div className="font-bold text-sm text-rose-950 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                        Account {currentUser.status.toUpperCase()}
                      </div>
                      <p className="text-[11px] text-rose-800 leading-relaxed">
                        Your library student account has been marked as <strong>{currentUser.status}</strong> by library administration. Desk check-in is not permitted. Please contact the front desk administrator to restore access.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-left flex items-center justify-between text-xs">
                        <div>
                          <span className="text-gray-500 block text-[11px]">Checking in as:</span>
                          <span className="font-bold text-gray-900">{currentUser.full_name}</span>
                          <span className="text-gray-500 text-[10px] block">{currentUser.email}</span>
                        </div>
                        <Badge variant="outline" className="text-[10px] bg-white">
                          {currentUser.role?.toUpperCase()}
                        </Badge>
                      </div>

                      <Button
                        variant="primary"
                        size="lg"
                        onClick={handleCheckIn}
                        disabled={actionLoading}
                        className="w-full text-base py-3 shadow-lg shadow-emerald-600/25 font-bold cursor-pointer"
                      >
                        {actionLoading ? 'Allocating Seat...' : 'Check In to ' + seat.seat_number}
                      </Button>
                    </>
                  )
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 text-left space-y-2">
                    <div className="font-bold text-sm text-amber-950 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-amber-700" />
                      Sign In Required to Occupy Desk
                    </div>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Please sign in with your student Google account or email to claim this desk and record your attendance session.
                    </p>
                    <div className="pt-2">
                      <Link
                        href={`/auth/login?redirect=${encodeURIComponent(`/seat/${seat.id}?token=${token || ''}`)}`}
                        className="block"
                      >
                        <Button variant="primary" size="lg" className="w-full gap-2 font-bold shadow-md shadow-emerald-600/20">
                          Sign In to Check In
                          <ArrowLeft className="w-4 h-4 rotate-180" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}

                {emailStatus && (
                  <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 flex items-center justify-center gap-1.5 animate-in fade-in">
                    <Mail className="w-3.5 h-3.5 text-blue-600" />
                    {emailStatus}
                  </div>
                )}
              </div>
            )}

            {/* SCENARIO 4: ACTIVE SESSION FOR CURRENT SCANNER */}
            {isCurrentOccupant && (
              <div className="space-y-6">
                {/* Active Session Status Box */}
                <div
                  className={`p-5 rounded-2xl border text-center transition-all ${
                    seat.status === 'break'
                      ? 'bg-amber-50/80 border-amber-300'
                      : 'bg-emerald-50/80 border-emerald-300'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <span
                      className={`w-3 h-3 rounded-full ${
                        seat.status === 'break' ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                      }`}
                    />
                    <span
                      className={`text-xs font-bold uppercase tracking-wider ${
                        seat.status === 'break' ? 'text-amber-900' : 'text-emerald-900'
                      }`}
                    >
                      {seat.status === 'break' ? 'Break in Progress' : 'Active Study Session'}
                    </span>
                  </div>

                  <h3 className="text-2xl font-black text-gray-900 mb-1">
                    {seat.seat_number} Locked to You
                  </h3>

                  {seat.status === 'break' ? (
                    <div className="mt-3 p-3 bg-white/90 rounded-xl border border-amber-200">
                      <div className="text-xs text-amber-800 font-semibold mb-1">
                        Break Time Remaining (30m limit):
                      </div>
                      <div className="text-3xl font-extrabold text-amber-600 font-mono">
                        {breakRemainingMinutes}m 00s
                      </div>
                      <p className="text-[11px] text-gray-500 mt-1">
                        Your desk is reserved. Resume before 30 mins to avoid auto-release.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-emerald-800">
                      Studying for: <strong className="font-mono text-sm">{elapsedMinutes} minutes</strong>
                    </div>
                  )}
                </div>

                {/* Session Actions */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Desk Controls:
                  </h4>

                  {seat.status === 'break' ? (
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={handleResume}
                      disabled={actionLoading}
                      className="w-full gap-2 font-bold bg-amber-600 hover:bg-amber-700 focus:ring-amber-500"
                    >
                      <Play className="w-5 h-5 fill-current" />
                      Resume Study Session
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={handleStepOut}
                      disabled={actionLoading}
                      className="w-full gap-2 font-semibold border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100"
                    >
                      <Coffee className="w-5 h-5 text-amber-600" />
                      Step Out / Break (30 Mins)
                    </Button>
                  )}

                  <Button
                    variant="danger"
                    size="lg"
                    onClick={handleCheckOut}
                    disabled={actionLoading}
                    className="w-full gap-2 font-bold shadow-md shadow-rose-600/20"
                  >
                    <LogOut className="w-5 h-5" />
                    Check Out &amp; Release Seat
                  </Button>
                </div>

                <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-600 space-y-1">
                  <div className="font-semibold text-gray-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Seat Safety Policy
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Always Check Out when leaving for the day. Total session duration will be recorded to your personal study log.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Printable Physical Sticker Preview */}
        <div className="text-center">
          <QRCodeDisplay
            value={typeof window !== 'undefined' ? window.location.href : `https://quietstudy.lib/seat/${seat.id}`}
            label={`Physical QR Sticker for ${seat.seat_number}`}
            subLabel="Print this sticker and paste on the physical desk surface"
            downloadFilename={`${seat.id}-qr-sticker.png`}
            size={160}
          />
        </div>
      </div>
    </div>
  );
}

export default function SeatPage({ params }: SeatPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
          Loading desk allocation details...
        </div>
      }
    >
      <SeatPageContent params={params} />
    </Suspense>
  );
}

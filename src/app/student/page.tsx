'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Flame,
  Clock,
  Calendar,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  QrCode,
  ArrowRight,
  Sparkles,
  BookOpen,
  Coffee,
  Receipt,
  Smartphone,
  ExternalLink,
  Shield,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getDemoStore, subscribeToStore, DEFAULT_LIBRARY_SETTINGS } from '@/lib/store/demo-store';
import { Seat, Profile, AttendanceSession, FeeRecord } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QRCodeDisplay } from '@/components/qr-code-display';

export default function StudentDashboardPage() {
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [feeRecord, setFeeRecord] = useState<FeeRecord | null>(null);
  const [activeSeat, setActiveSeat] = useState<Seat | null>(null);
  const [isSupabaseUser, setIsSupabaseUser] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    const store = getDemoStore();

    const sync = async () => {
      // 1. Check real Supabase authentication first
      const supabase = createClient();
      if (supabase) {
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (user) {
            setIsSupabaseUser(true);
            const { data: profile } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', user.id)
              .maybeSingle();

            if (profile) {
              setCurrentUser(profile);
            }

            // Real Seats
            const { data: seatsData } = await supabase.from('seats').select('*');
            if (seatsData && seatsData.length > 0) {
              setSeats(seatsData);
              const curSeat = seatsData.find(
                (s: Seat) => s.current_user_id === user.id && (s.status === 'occupied' || s.status === 'break')
              );
              setActiveSeat(curSeat || null);
            } else {
              setSeats(store.getData().seats);
            }

            // Real User Sessions
            const { data: sessData } = await supabase
              .from('attendance_sessions')
              .select('*')
              .eq('user_id', user.id)
              .order('check_in', { ascending: false });

            if (sessData) {
              setSessions(sessData);
            }

            // Real User Fee
            const { data: feeData } = await supabase
              .from('fee_records')
              .select('*')
              .eq('user_id', user.id)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();

            if (feeData) {
              setFeeRecord(feeData);
            }
            setIsAuthLoading(false);
            return;
          }
        } catch (err) {
          console.warn('Student page Supabase query failed:', err);
        }
      }

      // 2. Demo Store Fallback
      setIsSupabaseUser(false);
      const data = store.getData();
      const user = store.getCurrentUser();
      setCurrentUser(user);
      setSeats(data.seats);

      if (user) {
        // User sessions
        const userSessions = data.sessions.filter((s) => s.user_id === user.id);
        setSessions(userSessions);

        // User fee
        const fee = data.fees.find((f) => f.user_id === user.id);
        setFeeRecord(fee || null);

        // Active seat
        const curSeat = data.seats.find(
          (s) => s.current_user_id === user.id && (s.status === 'occupied' || s.status === 'break')
        );
        setActiveSeat(curSeat || null);
      } else {
        setSessions([]);
        setFeeRecord(null);
        setActiveSeat(null);
      }
      setIsAuthLoading(false);
    };

    sync();
    const unsub = subscribeToStore(sync);
    return () => unsub();
  }, []);

  // Compute Occupancy
  const totalSeats = seats.length;
  const occupiedCount = seats.filter((s) => s.status === 'occupied' || s.status === 'break').length;
  const vacantCount = seats.filter((s) => s.status === 'vacant').length;
  const occupancyPercent = totalSeats > 0 ? Math.round((occupiedCount / totalSeats) * 100) : 0;

  // Compute Study Stats (including active ongoing sessions)
  const totalMinutesStudied = sessions.reduce((acc, s) => {
    if (s.total_minutes) return acc + s.total_minutes;
    if (s.check_in && !s.check_out) {
      return acc + Math.max(1, Math.round((Date.now() - new Date(s.check_in).getTime()) / 60000));
    }
    return acc;
  }, 0);
  const studyHours = Math.floor(totalMinutesStudied / 60);
  const studyMins = totalMinutesStudied % 60;
  const formattedStudyTime = totalMinutesStudied >= 60 ? `${studyHours}h ${studyMins}m` : `${totalMinutesStudied}m`;
  const streakDays = sessions.length > 0 ? Math.min(7, Math.max(1, sessions.length)) : 0;

  // UPI payment link
  const feeAmount = feeRecord?.amount || DEFAULT_LIBRARY_SETTINGS.monthly_default_fee;
  const upiId = DEFAULT_LIBRARY_SETTINGS.upi_id;
  const upiName = DEFAULT_LIBRARY_SETTINGS.upi_name;
  const studentName = currentUser?.full_name || 'Student';
  const upiPayLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    upiName
  )}&am=${feeAmount}&tn=${encodeURIComponent(`QuietStudy Fee - ${studentName}`)}`;

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-gray-50/70 pb-16 pt-16 flex flex-col items-center justify-center">
        <div className="flex flex-col items-center gap-3 animate-pulse">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-400 flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-emerald-500/30">
            Q
          </div>
          <p className="text-sm font-bold text-gray-800">Loading Student Dashboard...</p>
          <div className="w-48 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div className="w-full h-full bg-emerald-600 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50/60 pb-16 pt-12">
        <div className="max-w-md mx-auto px-4 text-center space-y-6">
          <div className="p-8 bg-white border border-gray-200 rounded-3xl shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Student Portal Sign In</h2>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Sign in with your student account to check your attendance history, view active desk sessions, and track monthly fees.
              </p>
            </div>
            <div className="pt-2 flex flex-col gap-2">
              <Link href="/auth/login" className="w-full">
                <Button variant="primary" className="w-full gap-2 font-bold shadow-md shadow-emerald-600/20">
                  Sign In to Dashboard
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/" className="w-full">
                <Button variant="ghost" size="sm" className="w-full text-xs text-gray-500 hover:text-gray-900">
                  &larr; View Live Seat Map
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/60 pb-16 pt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Welcome back, {studentName} 👋
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              QuietStudy Student Self-Service &amp; Attendance Dashboard
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="outline" size="sm" className="gap-2">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                Live Desk Floor Plan
              </Button>
            </Link>
          </div>
        </div>

        {/* ADMIN ACCOUNT ALERT BANNER */}
        {currentUser?.role === 'admin' && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 text-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Shield className="w-5 h-5" />
              </div>
              <div className="text-xs">
                <span className="font-extrabold text-sm text-blue-950 block">Administrator Account Detected</span>
                You are signed in with an Admin account ({currentUser.email}). You have full privileges to manage library desks, students, and offline fees.
              </div>
            </div>
            <Link href="/admin">
              <Button variant="primary" size="sm" className="whitespace-nowrap font-bold bg-blue-600 hover:bg-blue-700 shadow-xs">
                Go to Admin Portal &rarr;
              </Button>
            </Link>
          </div>
        )}

        {/* ACCOUNT STATUS BANNER (If disabled or closed) */}
        {currentUser && (currentUser.status === 'disabled' || currentUser.status === 'closed') && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3 shadow-xs">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-sm text-rose-950">
                Account Status: {currentUser.status.toUpperCase()}
              </div>
              <p className="text-xs text-rose-800 mt-0.5">
                Your student account has been marked as <strong>{currentUser.status}</strong> by library administration. Study desk allocations and QR check-ins are restricted. Please reach out to the admin office to update your account status.
              </p>
            </div>
          </div>
        )}

        {/* ACTIVE SEAT BANNER (If currently seated) */}
        {activeSeat && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
                {activeSeat.status === 'break' ? (
                  <Coffee className="w-6 h-6 text-amber-200" />
                ) : (
                  <Clock className="w-6 h-6 text-white" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase tracking-wider font-bold bg-white/20 px-2 py-0.5 rounded">
                    Active Desk
                  </span>
                  <span className="text-xs text-emerald-100">
                    Status: <strong className="uppercase">{activeSeat.status}</strong>
                  </span>
                </div>
                <div className="text-xl font-black mt-0.5">
                  You are checked in at {activeSeat.seat_number}
                </div>
                <div className="text-xs text-emerald-100">{activeSeat.zone}</div>
              </div>
            </div>

            <Link href={`/seat/${activeSeat.id}?token=${activeSeat.qr_token}`}>
              <Button
                variant="secondary"
                size="md"
                className="w-full sm:w-auto font-bold text-emerald-950 bg-white hover:bg-emerald-50 shadow-sm"
              >
                Manage Session (Break / Check Out)
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        )}

        {/* TOP STATS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 sm:gap-6">
          {/* 1. Live Occupancy */}
          <Card className="border-emerald-200 shadow-xs">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Live Occupancy
                </CardDescription>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
              </div>
              <CardTitle className="text-2xl font-black text-gray-900 mt-1">
                {occupiedCount} / {totalSeats}{' '}
                <span className="text-sm font-semibold text-gray-500">({occupancyPercent}%)</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Progress Bar */}
              <div className="w-full bg-gray-100 rounded-full h-2 mt-1 overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all ${
                    occupancyPercent > 85
                      ? 'bg-rose-500'
                      : occupancyPercent > 60
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${occupancyPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-emerald-700 font-medium mt-2 flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-emerald-600 shrink-0" />
                {vacantCount} desks vacant right now
              </p>
            </CardContent>
          </Card>

          {/* 2. Total Hours Studied */}
          <Card className="shadow-xs">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Total Study Time
              </CardDescription>
              <CardTitle className="text-2xl font-black text-gray-900 mt-1 flex items-baseline gap-1.5">
                {formattedStudyTime}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-1 text-[11px] text-gray-500">
                <Clock className="w-3 h-3 text-emerald-600" />
                {totalMinutesStudied > 0
                  ? `${(totalMinutesStudied / 60).toFixed(1)} hrs across ${sessions.length} sessions`
                  : 'No study logs recorded yet'}
              </div>
            </CardContent>
          </Card>

          {/* 3. Daily Study Streak */}
          <Card className="shadow-xs bg-gradient-to-br from-amber-50/40 to-orange-50/30 border-amber-200">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                Study Streak
              </CardDescription>
              <CardTitle className="text-2xl font-black text-amber-900 mt-1 flex items-center gap-2">
                <span>{streakDays} Days</span>
                <span className="text-xl">🔥</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-amber-800">
                Consistent attendance unlocks peak focus!
              </p>
            </CardContent>
          </Card>

          {/* 4. Monthly Fee Status Card */}
          <Card className="shadow-xs">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Fee Status
                </CardDescription>
                <Badge variant={feeRecord?.status || 'pending'}>
                  {feeRecord?.status?.toUpperCase() || 'PENDING'}
                </Badge>
              </div>
              <CardTitle className="text-2xl font-black text-gray-900 mt-1">
                ₹{feeAmount}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-gray-500">
                Due: {feeRecord?.due_date || 'End of Month'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* TWO-COLUMN LOWER SECTION: STUDY LOG & OFFLINE FEE PAYMENT CARD */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left 2 Cols: Personal Study Log & Attendance History */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="shadow-xs">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-bold text-gray-900">
                      Personal Attendance &amp; Study History
                    </CardTitle>
                    <CardDescription className="text-xs text-gray-500">
                      Automatic timestamps from your desk QR check-ins
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs font-normal">
                    {sessions.length} Total Logs
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {sessions.length === 0 ? (
                  <div className="text-center py-12 text-gray-400 text-xs">
                    No study sessions recorded yet. Scan a desk QR code to start studying!
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] tracking-wider border-y border-gray-100">
                        <tr>
                          <th className="py-2.5 px-3 font-semibold">Desk</th>
                          <th className="py-2.5 px-3 font-semibold">Check-In</th>
                          <th className="py-2.5 px-3 font-semibold">Check-Out</th>
                          <th className="py-2.5 px-3 font-semibold">Duration</th>
                          <th className="py-2.5 px-3 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-gray-700">
                        {sessions.map((sess) => (
                          <tr key={sess.id} className="hover:bg-gray-50/80 transition-colors">
                            <td className="py-3 px-3 font-bold text-gray-900">
                              {sess.seat_number}
                            </td>
                            <td className="py-3 px-3">
                              {new Date(sess.check_in).toLocaleDateString([], {
                                month: 'short',
                                day: 'numeric',
                              })}{' '}
                              at{' '}
                              {new Date(sess.check_in).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="py-3 px-3">
                              {sess.check_out ? (
                                new Date(sess.check_out).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              ) : (
                                <span className="text-emerald-600 font-semibold italic">In Session</span>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono font-medium">
                              {sess.total_minutes
                                ? `${sess.total_minutes}m`
                                : sess.check_in && !sess.check_out
                                ? `${Math.max(1, Math.round((Date.now() - new Date(sess.check_in).getTime()) / 60000))}m (Active)`
                                : 'Active'}
                            </td>
                            <td className="py-3 px-3">
                              <Badge
                                variant={
                                  sess.status === 'completed'
                                    ? 'default'
                                    : sess.status === 'break'
                                    ? 'break'
                                    : 'vacant'
                                }
                                className="text-[10px]"
                              >
                                {sess.status.toUpperCase()}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Col: Offline Fee Payment Card with UPI QR */}
          <div className="space-y-6">
            <Card className="shadow-xs border-amber-200 bg-white">
              <CardHeader className="bg-amber-50/60 border-b border-amber-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-amber-600" />
                    Monthly Fee Status
                  </CardTitle>
                  <Badge variant={feeRecord?.status || 'pending'}>
                    {feeRecord?.status?.toUpperCase() || 'PENDING'}
                  </Badge>
                </div>
                <CardDescription className="text-xs text-amber-900/80">
                  Billing Period: {feeRecord?.month_year || 'Current Month'}
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-5 space-y-4">
                {/* Fee Detail rows */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">Subscription Fee:</span>
                    <span className="font-bold text-gray-900 text-sm">₹{feeAmount}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-100">
                    <span className="text-gray-500">Due Date:</span>
                    <span className="font-semibold text-gray-900">
                      {feeRecord?.due_date || '25th of the month'}
                    </span>
                  </div>
                  {feeRecord?.status === 'paid' && (
                    <div className="flex justify-between py-1 border-b border-gray-100 bg-emerald-50/60 px-2 rounded">
                      <span className="text-emerald-800 font-semibold">Receipt Number:</span>
                      <span className="font-mono font-bold text-emerald-950">
                        {feeRecord.receipt_number || 'RCPT-1001'}
                      </span>
                    </div>
                  )}
                </div>

                {/* If Paid: Show Success Acknowledgment */}
                {feeRecord?.status === 'paid' ? (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
                    <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
                    <h5 className="font-bold text-emerald-950 text-sm">Fees Paid for this Month</h5>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      Thank you! Your offline payment was confirmed by the library admin. An official email receipt was dispatched to {currentUser?.email}.
                    </p>
                  </div>
                ) : (
                  /* If Pending or Overdue: Show UPI QR & Quick Payment Action */
                  <div className="space-y-4">
                    <div className="text-center">
                      <p className="text-xs font-semibold text-gray-800 mb-2">
                        Scan to Pay via Any UPI App:
                      </p>
                      <QRCodeDisplay
                        value={upiPayLink}
                        size={150}
                        label=""
                        subLabel="GPay / PhonePe / Paytm / BHIM"
                        downloadFilename="library-fee-upi.png"
                        showActions={false}
                      />
                    </div>

                    <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-1.5 text-center">
                      <div>
                        UPI ID:{' '}
                        <code className="font-bold bg-white px-2 py-0.5 rounded border border-gray-200 text-gray-900">
                          {upiId}
                        </code>
                      </div>
                      <div className="text-[11px] text-gray-500">Payee: {upiName}</div>

                      <div className="pt-2">
                        <a href={upiPayLink} className="block">
                          <Button variant="primary" size="sm" className="w-full gap-1.5 font-bold">
                            <Smartphone className="w-3.5 h-3.5" />
                            Open UPI App (₹{feeAmount})
                          </Button>
                        </a>
                      </div>
                    </div>

                    <p className="text-[10px] text-gray-400 text-center leading-tight">
                      After completing your transfer, notify the library front desk with your UPI reference number for instant receipt verification.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

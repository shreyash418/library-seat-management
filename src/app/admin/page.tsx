'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Shield,
  Users,
  CreditCard,
  Grid,
  CheckCircle,
  AlertCircle,
  Coffee,
  Wrench,
  Search,
  Mail,
  Receipt,
  Download,
  ExternalLink,
  RefreshCw,
  LogOut,
  QrCode,
  DollarSign,
  Clock,
  Sparkles,
  UserPlus,
  PlusCircle,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getDemoStore, subscribeToStore, DEFAULT_LIBRARY_SETTINGS } from '@/lib/store/demo-store';
import { Seat, Profile, AttendanceSession, FeeRecord, PaymentMode } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { QRCodeDisplay } from '@/components/qr-code-display';

export default function AdminPortalPage() {
  const [activeTab, setActiveTab] = useState<'map' | 'fees' | 'students' | 'stickers'>('map');

  const [seats, setSeats] = useState<Seat[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);

  // Selected seat for modal override
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);
  const [isSeatModalOpen, setIsSeatModalOpen] = useState(false);

  // Fee modal state
  const [selectedFee, setSelectedFee] = useState<FeeRecord | null>(null);
  const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('upi');
  const [transactionRef, setTransactionRef] = useState('');
  const [feeNotes, setFeeNotes] = useState('');
  const [isSubmittingFee, setIsSubmittingFee] = useState(false);

  // Student history modal
  const [selectedStudent, setSelectedStudent] = useState<Profile | null>(null);
  const [isStudentHistoryOpen, setIsStudentHistoryOpen] = useState(false);

  // Notification / Toast banner
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  // Search queries
  const [searchFeeQuery, setSearchFeeQuery] = useState('');
  const [searchStudentQuery, setSearchStudentQuery] = useState('');

  // Add Student modal state
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isSubmittingStudent, setIsSubmittingStudent] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [newStudentPhone, setNewStudentPhone] = useState('');
  const [newStudentFee, setNewStudentFee] = useState('800');
  const [newStudentDueDate, setNewStudentDueDate] = useState('');

  // Add Desk modal state
  const [isAddDeskOpen, setIsAddDeskOpen] = useState(false);
  const [isSubmittingDesk, setIsSubmittingDesk] = useState(false);
  const [newDeskNumber, setNewDeskNumber] = useState('');
  const [newDeskZone, setNewDeskZone] = useState('Silent Zone (Floor 1)');

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 5000);
  };

  const sync = useCallback(async () => {
    const store = getDemoStore();
    const supabase = createClient();
    if (supabase) {
      try {
        const [profilesRes, seatsRes, feesRes, sessionsRes] = await Promise.all([
          supabase.from('profiles').select('*').order('created_at', { ascending: false }),
          supabase.from('seats').select('*').order('seat_number'),
          supabase.from('fee_records').select('*').order('created_at', { ascending: false }),
          supabase.from('attendance_sessions').select('*').order('check_in', { ascending: false }),
        ]);

        if (profilesRes.data) {
          setProfiles(profilesRes.data);
        } else {
          setProfiles(store.getData().profiles);
        }

        if (seatsRes.data && seatsRes.data.length > 0) {
          setSeats(seatsRes.data);
          if (selectedSeat) {
            const updated = seatsRes.data.find((s: Seat) => s.id === selectedSeat.id);
            if (updated) setSelectedSeat(updated);
          }
        } else {
          setSeats(store.getData().seats);
        }

        if (feesRes.data) {
          setFees(feesRes.data);
        } else {
          setFees(store.getData().fees);
        }

        if (sessionsRes.data) {
          setSessions(sessionsRes.data);
        } else {
          setSessions(store.getData().sessions);
        }
        return;
      } catch (err) {
        console.warn('Supabase admin sync failed:', err);
      }
    }

    // Demo store fallback
    const data = store.getData();
    setSeats(data.seats);
    setProfiles(data.profiles);
    setFees(data.fees);
    setSessions(data.sessions);

    if (selectedSeat) {
      const updated = data.seats.find((s) => s.id === selectedSeat.id);
      if (updated) setSelectedSeat(updated);
    }
  }, [selectedSeat]);

  useEffect(() => {
    sync();
    const unsub = subscribeToStore(sync);
    return () => unsub();
  }, [sync]);

  const handleEnrollStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const studentName = newStudentName.trim();
    const studentEmail = newStudentEmail.trim().toLowerCase();
    const studentPhone = newStudentPhone.trim();
    const feeAmount = Number(newStudentFee) || 800;
    const currentMonth = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date());
    const dueDate = newStudentDueDate || new Date(Date.now() + 15 * 86400 * 1000).toISOString().split('T')[0];

    if (!studentName || !studentEmail) {
      showToast('Please enter both student name and email', 'error');
      return;
    }

    setIsSubmittingStudent(true);
    try {
      const supabase = createClient();
      const studentId = crypto.randomUUID();

      if (supabase) {
        // Try inserting directly to Supabase profiles
        const { error: profileErr } = await supabase.from('profiles').insert({
          id: studentId,
          full_name: studentName,
          email: studentEmail,
          phone: studentPhone || null,
          monthly_fee: feeAmount,
          role: 'student',
        });

        if (!profileErr) {
          // Insert initial fee record in Supabase
          await supabase.from('fee_records').insert({
            user_id: studentId,
            user_name: studentName,
            user_email: studentEmail,
            user_phone: studentPhone || null,
            amount: feeAmount,
            month_year: currentMonth,
            due_date: dueDate,
            status: 'pending',
            notes: 'Initial admission fee record',
          });
        } else {
          console.warn('Supabase profile insert error:', profileErr);
          if (profileErr.code === '42501' || profileErr.message?.includes('violates row-level security')) {
            showToast('Note: Run migration 002 in Supabase SQL editor to enable database writes. Enrolled locally.', 'info');
          } else if (profileErr.message?.includes('foreign key constraint')) {
            showToast('Note: Run migration 002 in Supabase SQL editor to drop offline foreign key. Enrolled locally.', 'info');
          }
        }
      }

      // Also save to active application store
      const store = getDemoStore();
      store.enrollStudent({
        full_name: studentName,
        email: studentEmail,
        phone: studentPhone,
        monthly_fee: feeAmount,
        due_date: dueDate,
      });

      await sync();

      showToast(`Student ${studentName} enrolled successfully!`);
      setIsAddStudentOpen(false);
      setNewStudentName('');
      setNewStudentEmail('');
      setNewStudentPhone('');
      setNewStudentFee('800');
      setNewStudentDueDate('');
    } catch (err: any) {
      showToast(err.message || 'Failed to enroll student', 'error');
    } finally {
      setIsSubmittingStudent(false);
    }
  };

  const handleAddDeskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const deskNum = newDeskNumber.trim();
    if (!deskNum) return;

    setIsSubmittingDesk(true);
    try {
      const seatNumFormatted = deskNum.startsWith('Desk') ? deskNum : `Desk ${deskNum}`;
      const nextIdNum = seats.length + 1;
      const newId = `SEAT-${String(nextIdNum).padStart(2, '0')}`;
      const qrToken = `qr_desk_${nextIdNum}_token_${Math.random().toString(36).substring(2, 8)}`;
      const nowIso = new Date().toISOString();

      const supabase = createClient();
      if (supabase) {
        await supabase.from('seats').insert({
          id: newId,
          seat_number: seatNumFormatted,
          zone: newDeskZone || 'Silent Zone (Floor 1)',
          qr_token: qrToken,
          status: 'vacant',
          updated_at: nowIso,
        });
      }

      const store = getDemoStore();
      store.addNewSeat({
        seat_number: deskNum,
        zone: newDeskZone,
      });

      await sync();
      showToast(`${seatNumFormatted} added! QR code and sticker ready.`);
      setIsAddDeskOpen(false);
      setNewDeskNumber('');
    } catch (err: any) {
      showToast(err.message || 'Failed to create desk', 'error');
    } finally {
      setIsSubmittingDesk(false);
    }
  };

  // Seat Stats
  const totalSeats = seats.length;
  const vacantSeats = seats.filter((s) => s.status === 'vacant');
  const occupiedSeats = seats.filter((s) => s.status === 'occupied');
  const breakSeats = seats.filter((s) => s.status === 'break');
  const maintenanceSeats = seats.filter((s) => s.status === 'maintenance');
  const occupancyPercent = totalSeats > 0 ? Math.round(((occupiedSeats.length + breakSeats.length) / totalSeats) * 100) : 0;

  // Manual Override Actions
  const handleOverrideStatus = async (newStatus: Seat['status']) => {
    if (!selectedSeat) return;
    try {
      const supabase = createClient();
      if (supabase) {
        await supabase.from('seats').update({
          status: newStatus,
          current_user_id: newStatus === 'vacant' || newStatus === 'maintenance' ? null : selectedSeat.current_user_id,
          current_user_name: newStatus === 'vacant' || newStatus === 'maintenance' ? null : selectedSeat.current_user_name,
          current_user_email: newStatus === 'vacant' || newStatus === 'maintenance' ? null : selectedSeat.current_user_email,
          break_started_at: newStatus === 'break' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        }).eq('id', selectedSeat.id);
      }
      const store = getDemoStore();
      store.adminOverride(selectedSeat.id, newStatus);
      await sync();
      showToast(`${selectedSeat.seat_number} manually updated to ${newStatus.toUpperCase()}`);
      setIsSeatModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to update seat', 'error');
    }
  };

  // Submit Fee Payment
  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFee) return;

    setIsSubmittingFee(true);
    try {
      const receiptNumber = `RCPT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const nowIso = new Date().toISOString();
      const verifiedRef = transactionRef || `CASH-VERIFIED-${Date.now().toString().slice(-4)}`;

      const supabase = createClient();
      if (supabase) {
        try {
          await supabase.from('fee_records').update({
            status: 'paid',
            payment_mode: paymentMode,
            transaction_ref: verifiedRef,
            receipt_number: receiptNumber,
            notes: feeNotes || null,
            paid_at: nowIso,
          }).eq('id', selectedFee.id);
        } catch (err) {
          console.warn('Supabase fee update error:', err);
        }
      }

      const store = getDemoStore();
      const res = store.markFeePaid(selectedFee.id, {
        paymentMode,
        transactionRef: verifiedRef,
        notes: feeNotes,
      });

      await sync();

      setIsFeeModalOpen(false);
      showToast(`Payment marked as PAID! Receipt ${receiptNumber} generated.`);

      // Dispatch Nodemailer Receipt Email
      try {
        await fetch('/api/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'payment_receipt',
            payload: {
              toEmail: selectedFee.user_email,
              studentName: selectedFee.user_name,
              amount: selectedFee.amount,
              paymentMode: paymentMode.toUpperCase(),
              transactionRef: verifiedRef,
              receiptNumber: receiptNumber,
              paidAt: new Date().toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }),
              monthYear: selectedFee.month_year,
            },
          }),
        });
        showToast(`Receipt email sent to ${selectedFee.user_email}`);
      } catch {
        // Fallback
      }
    } finally {
      setIsSubmittingFee(false);
      setTransactionRef('');
      setFeeNotes('');
    }
  };

  // Send Fee Reminder Email
  const handleSendReminder = async (fee: FeeRecord) => {
    showToast(`Dispatching reminder email to ${fee.user_email}...`, 'info');
    try {
      const store = getDemoStore();
      store.markReminderSent(fee.id);

      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'fee_reminder',
          payload: {
            toEmail: fee.user_email,
            studentName: fee.user_name,
            dueAmount: fee.amount,
            dueDate: fee.due_date,
            monthYear: fee.month_year,
            upiId: DEFAULT_LIBRARY_SETTINGS.upi_id,
            upiName: DEFAULT_LIBRARY_SETTINGS.upi_name,
          },
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast(
          data.simulated
            ? `Reminder email simulated for ${fee.user_name} (credentials optional)`
            : `Fee reminder email sent to ${fee.user_email}!`
        );
      } else {
        showToast(`Email error: ${data.error}`, 'error');
      }
    } catch {
      showToast(`Failed to trigger email dispatcher`, 'error');
    }
  };

  // Filtered lists
  const filteredFees = fees.filter(
    (f) =>
      (f.user_name || '').toLowerCase().includes(searchFeeQuery.toLowerCase()) ||
      (f.user_email || '').toLowerCase().includes(searchFeeQuery.toLowerCase()) ||
      (f.status || '').toLowerCase().includes(searchFeeQuery.toLowerCase())
  );

  const studentProfiles = profiles.filter((p) => p.role === 'student');
  const filteredStudents = studentProfiles.filter(
    (s) =>
      s.full_name.toLowerCase().includes(searchStudentQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchStudentQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50/70 pb-20 pt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Toast Notification */}
        {toastMessage && (
          <div
            className={`p-3.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between shadow-md animate-in slide-in-from-top ${
              toastMessage.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : toastMessage.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <span>{toastMessage.text}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="text-xs opacity-70 hover:opacity-100 ml-4 font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* Admin Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <Shield className="w-4 h-4" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                QuietStudy Admin Portal
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Live Seat Map &bull; Offline Fee Tracker &bull; Manual Overrides &bull; Nodemailer Engine
            </p>
          </div>

          {/* Quick tab switcher */}
          <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-gray-200 shadow-xs">
            <button
              onClick={() => setActiveTab('map')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'map'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              Live Seat Map
            </button>
            <button
              onClick={() => setActiveTab('fees')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'fees'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              Offline Fee Tracker
            </button>
            <button
              onClick={() => setActiveTab('students')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'students'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Students &amp; Attendance
            </button>
            <button
              onClick={() => setActiveTab('stickers')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'stickers'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              Print Desk QRs
            </button>
          </div>
        </div>

        {/* TAB 1: LIVE VISUAL SEAT MAP */}
        {activeTab === 'map' && (
          <div className="space-y-6">
            {/* Top Stat Indicators */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
              <Card className="p-4 shadow-xs">
                <div className="text-[11px] font-semibold uppercase text-gray-500">Total Desks</div>
                <div className="text-2xl font-black text-gray-900 mt-1">{totalSeats}</div>
                <div className="text-[10px] text-gray-400 mt-1">2 Physical Zones</div>
              </Card>

              <Card className="p-4 shadow-xs bg-emerald-50/50 border-emerald-200">
                <div className="text-[11px] font-semibold uppercase text-emerald-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Vacant Desks
                </div>
                <div className="text-2xl font-black text-emerald-950 mt-1">{vacantSeats.length}</div>
                <div className="text-[10px] text-emerald-700 mt-1">Available for QR scan</div>
              </Card>

              <Card className="p-4 shadow-xs bg-rose-50/50 border-rose-200">
                <div className="text-[11px] font-semibold uppercase text-rose-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  Occupied
                </div>
                <div className="text-2xl font-black text-rose-950 mt-1">{occupiedSeats.length}</div>
                <div className="text-[10px] text-rose-700 mt-1">Active studying</div>
              </Card>

              <Card className="p-4 shadow-xs bg-amber-50/50 border-amber-200">
                <div className="text-[11px] font-semibold uppercase text-amber-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  On Break
                </div>
                <div className="text-2xl font-black text-amber-950 mt-1">{breakSeats.length}</div>
                <div className="text-[10px] text-amber-700 mt-1">30m lock holding</div>
              </Card>

              <Card className="p-4 shadow-xs bg-slate-50 border-slate-200 col-span-2 sm:col-span-1">
                <div className="text-[11px] font-semibold uppercase text-slate-700 flex items-center gap-1.5">
                  <Wrench className="w-3 h-3 text-slate-500" />
                  Maintenance
                </div>
                <div className="text-2xl font-black text-slate-900 mt-1">{maintenanceSeats.length}</div>
                <div className="text-[10px] text-slate-500 mt-1">{occupancyPercent}% occupancy rate</div>
              </Card>
            </div>

            {/* SEAT GRID */}
            <Card className="shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <div>
                  <CardTitle className="text-lg font-bold text-gray-900">
                    Real-Time Library Floor Grid
                  </CardTitle>
                  <CardDescription className="text-xs text-gray-500 mt-0.5">
                    Click any desk to inspect occupant details, print QR sticker, or manually override status.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-3">
                  <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-gray-500">
                    <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500" /> Vacant
                    <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500 ml-2" /> Occupied
                    <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 ml-2" /> Break
                    <span className="inline-block w-2.5 h-2.5 rounded-full bg-gray-400 ml-2" /> Maintenance
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsAddDeskOpen(true)}
                    className="gap-1.5 border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 text-xs cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
                    Add Desk
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {seats.length === 0 ? (
                  <div className="py-12 text-center text-xs text-gray-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Grid className="w-8 h-8 text-gray-300" />
                      <span className="font-semibold text-gray-700">No desks added yet</span>
                      <span className="text-[11px] text-gray-400">Click &quot;Add Desk&quot; above to add your first study desk to the floor plan.</span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3">
                    {seats.map((seat) => {
                    const isVacant = seat.status === 'vacant';
                    const isOccupied = seat.status === 'occupied';
                    const isBreak = seat.status === 'break';
                    const isMaint = seat.status === 'maintenance';

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        onClick={() => {
                          setSelectedSeat(seat);
                          setIsSeatModalOpen(true);
                        }}
                        className={`p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[110px] relative hover:shadow-md hover:scale-[1.02] ${
                          isVacant
                            ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 hover:bg-emerald-100/80'
                            : isOccupied
                            ? 'bg-rose-50 border-rose-300 text-rose-950 hover:bg-rose-100/80'
                            : isBreak
                            ? 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100/80'
                            : 'bg-slate-100 border-slate-300 text-slate-800 opacity-75'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-extrabold text-sm">{seat.seat_number}</span>
                            <span
                              className={`w-2 h-2 rounded-full ${
                                isVacant
                                  ? 'bg-emerald-500'
                                  : isOccupied
                                  ? 'bg-rose-500'
                                  : isBreak
                                  ? 'bg-amber-500 animate-pulse'
                                  : 'bg-gray-400'
                              }`}
                            />
                          </div>
                          <p className="text-[10px] opacity-75 line-clamp-1">{seat.zone.split('(')[0]}</p>
                        </div>

                        <div className="mt-2 pt-2 border-t border-black/5">
                          {isOccupied && (
                            <div className="text-[11px] font-semibold truncate text-rose-900">
                              👤 {seat.current_user_name || 'Occupied'}
                            </div>
                          )}
                          {isBreak && (
                            <div className="text-[11px] font-semibold text-amber-900 flex items-center gap-1">
                              <Coffee className="w-3 h-3" />
                              Break
                            </div>
                          )}
                          {isVacant && (
                            <div className="text-[10px] text-emerald-700 font-medium">
                              Vacant • Scan to lock
                            </div>
                          )}
                          {isMaint && (
                            <div className="text-[10px] text-slate-500 font-medium">
                              Maintenance
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 2: OFFLINE FEE TRACKER */}
        {activeTab === 'fees' && (
          <div className="space-y-6">
            <Card className="shadow-xs">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
                <div>
                  <CardTitle className="text-lg font-bold text-gray-900">
                    Offline Fee Tracker &amp; Receipts
                  </CardTitle>
                  <CardDescription className="text-xs text-gray-500">
                    Track cash / UPI payments, record transaction IDs, and trigger Nodemailer reminder &amp; receipt emails.
                  </CardDescription>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3" />
                  <Input
                    placeholder="Search by student or status..."
                    value={searchFeeQuery}
                    onChange={(e) => setSearchFeeQuery(e.target.value)}
                    className="pl-8 text-xs"
                  />
                </div>
              </CardHeader>

              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] tracking-wider border-y border-gray-100">
                      <tr>
                        <th className="py-3 px-3 font-semibold">Student</th>
                        <th className="py-3 px-3 font-semibold">Billing Period</th>
                        <th className="py-3 px-3 font-semibold">Amount</th>
                        <th className="py-3 px-3 font-semibold">Due Date</th>
                        <th className="py-3 px-3 font-semibold">Status</th>
                        <th className="py-3 px-3 font-semibold">Payment Details</th>
                        <th className="py-3 px-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-700">
                      {filteredFees.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-xs text-gray-500">
                            <div className="flex flex-col items-center justify-center gap-2">
                              <CreditCard className="w-8 h-8 text-gray-300" />
                              <span className="font-semibold text-gray-700">No fee records found</span>
                              <span className="text-[11px] text-gray-400">
                                {searchFeeQuery ? 'No fee records match your search criteria.' : 'Enrolling a student automatically generates their monthly billing card.'}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredFees.map((fee) => (
                        <tr key={fee.id} className="hover:bg-gray-50/80 transition-colors">
                          <td className="py-3.5 px-3">
                            <div className="font-bold text-gray-900">{fee.user_name}</div>
                            <div className="text-[10px] text-gray-400">{fee.user_email}</div>
                            {fee.user_phone && (
                              <div className="text-[10px] text-gray-400">{fee.user_phone}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-3 font-medium">{fee.month_year}</td>
                          <td className="py-3.5 px-3 font-extrabold text-gray-900 text-sm">
                            ₹{fee.amount}
                          </td>
                          <td className="py-3.5 px-3 font-medium">{fee.due_date}</td>
                          <td className="py-3.5 px-3">
                            <Badge variant={fee.status}>
                              {fee.status.toUpperCase()}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-3 text-[11px]">
                            {fee.status === 'paid' ? (
                              <div>
                                <span className="font-semibold text-emerald-800 uppercase">
                                  {fee.payment_mode || 'UPI'}
                                </span>
                                <div className="text-[10px] font-mono text-gray-500">
                                  {fee.receipt_number}
                                </div>
                                {fee.transaction_ref && (
                                  <div className="text-[10px] text-gray-400 truncate max-w-[150px]">
                                    Ref: {fee.transaction_ref}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400 italic">Awaiting Payment</span>
                            )}
                          </td>
                          <td className="py-3.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                            {fee.status !== 'paid' && (
                              <>
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedFee(fee);
                                    setIsFeeModalOpen(true);
                                  }}
                                  className="text-xs"
                                >
                                  Mark as Paid
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleSendReminder(fee)}
                                  className="text-xs gap-1"
                                  title="Send instant HTML email via Nodemailer"
                                >
                                  <Mail className="w-3 h-3 text-amber-600" />
                                  Send Reminder
                                </Button>
                              </>
                            )}

                            {fee.status === 'paid' && (
                              <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-semibold">
                                <CheckCircle className="w-3.5 h-3.5" />
                                Paid &amp; Receipted
                              </span>
                            )}
                          </td>
                        </tr>
                      )))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 3: ENROLLED STUDENTS & ATTENDANCE LOG */}
        {activeTab === 'students' && (
          <div className="space-y-6">
            <Card className="shadow-xs">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
                <div>
                  <CardTitle className="text-lg font-bold text-gray-900">
                    Enrolled Students Directory
                  </CardTitle>
                  <CardDescription className="text-xs text-gray-500">
                    Search students, view full attendance session histories, and fee compliance.
                  </CardDescription>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3" />
                    <Input
                      placeholder="Search by student name or email..."
                      value={searchStudentQuery}
                      onChange={(e) => setSearchStudentQuery(e.target.value)}
                      className="pl-8 text-xs"
                    />
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setIsAddStudentOpen(true)}
                    className="gap-1.5 whitespace-nowrap text-xs w-full sm:w-auto font-bold shadow-xs cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Enroll New Student
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] tracking-wider border-y border-gray-100">
                      <tr>
                        <th className="py-3 px-3 font-semibold">Student Name</th>
                        <th className="py-3 px-3 font-semibold">Email</th>
                        <th className="py-3 px-3 font-semibold">Phone</th>
                        <th className="py-3 px-3 font-semibold">Total Sessions</th>
                        <th className="py-3 px-3 font-semibold">Study Hours</th>
                        <th className="py-3 px-3 font-semibold text-right">Attendance Log</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-700">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-xs text-gray-500">
                            <div className="flex flex-col items-center justify-center gap-2">
                              <Users className="w-8 h-8 text-gray-300" />
                              <span className="font-semibold text-gray-700">No students registered yet</span>
                              <span className="text-[11px] text-gray-400">
                                {searchStudentQuery ? 'No students match your search criteria.' : 'Click "Enroll New Student" above to register your first student.'}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((st) => {
                          const userSessions = sessions.filter((s) => s.user_id === st.id);
                          const totalMins = userSessions.reduce((a, b) => a + (b.total_minutes || 0), 0);
                          const hours = (totalMins / 60).toFixed(1);

                          return (
                            <tr key={st.id} className="hover:bg-gray-50/80 transition-colors">
                              <td className="py-3 px-3 font-bold text-gray-900">{st.full_name}</td>
                              <td className="py-3 px-3 font-mono text-gray-600">{st.email}</td>
                              <td className="py-3 px-3">{st.phone || 'N/A'}</td>
                              <td className="py-3 px-3 font-semibold">{userSessions.length} sessions</td>
                              <td className="py-3 px-3 font-bold text-emerald-700">{hours} hrs</td>
                              <td className="py-3 px-3 text-right">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedStudent(st);
                                    setIsStudentHistoryOpen(true);
                                  }}
                                  className="text-xs gap-1"
                                >
                                  View Log ({userSessions.length})
                                </Button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 4: PRINTABLE DESK QR STICKERS */}
        {activeTab === 'stickers' && (
          <div className="space-y-6">
            <Card className="shadow-xs">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-gray-900">
                  Printable Physical Desk Stickers
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Each desk has a unique cryptographic token QR code. Download high-res PNG stickers to print and stick on each library table.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {seats.length === 0 ? (
                  <div className="py-12 text-center text-xs text-gray-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <QrCode className="w-8 h-8 text-gray-300" />
                      <span className="font-semibold text-gray-700">No desks configured</span>
                      <span className="text-[11px] text-gray-400">Click &quot;Add Desk&quot; in the Live Seat Map tab to create desks and generate printable QR stickers.</span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                    {seats.map((seat) => {
                      const qrUrl =
                        typeof window !== 'undefined'
                          ? `${window.location.origin}/seat/${seat.id}?token=${seat.qr_token}`
                          : `https://quietstudy.lib/seat/${seat.id}?token=${seat.qr_token}`;

                      return (
                        <div key={seat.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 text-center">
                          <QRCodeDisplay
                            value={qrUrl}
                            size={150}
                            label={seat.seat_number}
                            subLabel={seat.zone}
                            downloadFilename={`${seat.id}-sticker.png`}
                          />
                          <div className="mt-2 text-[10px] font-mono text-gray-400 truncate">
                            {seat.id}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* MODAL 1: SEAT INSPECTION & MANUAL OVERRIDE */}
        {selectedSeat && (
          <Modal
            isOpen={isSeatModalOpen}
            onClose={() => setIsSeatModalOpen(false)}
            title={`Manage ${selectedSeat.seat_number}`}
            description={selectedSeat.zone}
          >
            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Current Status:</span>
                  <Badge variant={selectedSeat.status}>
                    {selectedSeat.status.toUpperCase()}
                  </Badge>
                </div>
                {selectedSeat.current_user_name && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Current Seated User:</span>
                    <span className="font-bold text-gray-900">{selectedSeat.current_user_name}</span>
                  </div>
                )}
                {selectedSeat.session_started_at && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Session Started:</span>
                    <span>
                      {new Date(selectedSeat.session_started_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-500">QR Desk ID:</span>
                  <span className="font-mono">{selectedSeat.id}</span>
                </div>
              </div>

              {/* Manual Override Actions */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-700 block uppercase tracking-wider">
                  Admin Manual Override:
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOverrideStatus('vacant')}
                    className="border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
                  >
                    Force Vacant
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOverrideStatus('maintenance')}
                    className="border-slate-300 text-slate-800 bg-slate-50 hover:bg-slate-100"
                  >
                    Put in Maintenance
                  </Button>
                </div>

                {(selectedSeat.status === 'occupied' || selectedSeat.status === 'break') && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleOverrideStatus('vacant')}
                    className="w-full mt-2"
                  >
                    Force Check-Out Current Student
                  </Button>
                )}
              </div>

              {/* View QR Link */}
              <div className="pt-2 border-t border-gray-100 text-center">
                <Link
                  href={`/seat/${selectedSeat.id}?token=${selectedSeat.qr_token}`}
                  target="_blank"
                  className="text-xs text-emerald-700 hover:underline inline-flex items-center gap-1 font-semibold"
                >
                  Open Physical QR Check-in Page <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </Modal>
        )}

        {/* MODAL 2: MARK AS PAID */}
        {selectedFee && (
          <Modal
            isOpen={isFeeModalOpen}
            onClose={() => setIsFeeModalOpen(false)}
            title="Mark Fee as Paid"
            description={`Recording payment for ${selectedFee.user_name} (${selectedFee.month_year})`}
          >
            <form onSubmit={handleConfirmPayment} className="space-y-4">
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs space-y-1">
                <div className="flex justify-between font-bold text-emerald-950">
                  <span>Monthly Fee Amount:</span>
                  <span className="text-sm">₹{selectedFee.amount}</span>
                </div>
                <div className="text-emerald-800">Billing Month: {selectedFee.month_year}</div>
                <div className="text-emerald-800">Student Email: {selectedFee.user_email}</div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700 block">Payment Mode:</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['upi', 'cash', 'card'] as PaymentMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMode(mode)}
                      className={`py-2 px-3 rounded-lg text-xs font-bold uppercase transition border ${
                        paymentMode === mode
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700 block">
                  Transaction Reference / UTR Number:
                </label>
                <Input
                  placeholder={paymentMode === 'cash' ? 'Cash Receipt No.' : 'e.g. UPI/62910481920/AXIS'}
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  required={paymentMode !== 'cash'}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700 block">
                  Admin Notes (Optional):
                </label>
                <Textarea
                  placeholder="e.g. Paid in cash at reception / Verified on GPay"
                  value={feeNotes}
                  onChange={(e) => setFeeNotes(e.target.value)}
                />
              </div>

              <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-[11px] text-blue-900 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                Submitting will auto-generate a receipt and trigger an email to {selectedFee.user_email}.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <Button variant="ghost" size="sm" type="button" onClick={() => setIsFeeModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" disabled={isSubmittingFee}>
                  {isSubmittingFee ? 'Saving...' : 'Confirm & Dispatch Receipt'}
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* MODAL 3: STUDENT ATTENDANCE HISTORY */}
        {selectedStudent && (
          <Modal
            isOpen={isStudentHistoryOpen}
            onClose={() => setIsStudentHistoryOpen(false)}
            title={`Attendance History - ${selectedStudent.full_name}`}
            description={selectedStudent.email}
            maxWidth="lg"
          >
            <div className="space-y-4">
              {sessions.filter((s) => s.user_id === selectedStudent.id).length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">
                  No attendance records logged yet for this student.
                </p>
              ) : (
                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] tracking-wider border-b">
                      <tr>
                        <th className="py-2 px-3">Seat</th>
                        <th className="py-2 px-3">Check-In</th>
                        <th className="py-2 px-3">Check-Out</th>
                        <th className="py-2 px-3">Total Mins</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {sessions
                        .filter((s) => s.user_id === selectedStudent.id)
                        .map((s) => (
                          <tr key={s.id}>
                            <td className="py-2.5 px-3 font-bold">{s.seat_number}</td>
                            <td className="py-2.5 px-3">{new Date(s.check_in).toLocaleString()}</td>
                            <td className="py-2.5 px-3">
                              {s.check_out ? new Date(s.check_out).toLocaleTimeString() : 'In Progress'}
                            </td>
                            <td className="py-2.5 px-3 font-mono">{s.total_minutes || '-'} mins</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex justify-end pt-2 border-t">
                <Button variant="secondary" size="sm" onClick={() => setIsStudentHistoryOpen(false)}>
                  Close
                </Button>
              </div>
            </div>
          </Modal>
        )}

        {/* MODAL 4: ENROLL NEW STUDENT */}
        <Modal
          isOpen={isAddStudentOpen}
          onClose={() => setIsAddStudentOpen(false)}
          title="Enroll New Student"
          description="Register a new student, assign their seat fee, and generate their initial billing record."
        >
          <form onSubmit={handleEnrollStudentSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1">
                Student Full Name *
              </label>
              <Input
                type="text"
                placeholder="e.g. Arjun Kapoor"
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1">
                Student Email *
              </label>
              <Input
                type="email"
                placeholder="arjun@example.com"
                value={newStudentEmail}
                onChange={(e) => setNewStudentEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1">
                Phone Number (WhatsApp for Fee Reminders)
              </label>
              <Input
                type="tel"
                placeholder="+91 98765 43210"
                value={newStudentPhone}
                onChange={(e) => setNewStudentPhone(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Monthly Fee (₹)
                </label>
                <Input
                  type="number"
                  placeholder="800"
                  value={newStudentFee}
                  onChange={(e) => setNewStudentFee(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Initial Due Date
                </label>
                <Input
                  type="date"
                  value={newStudentDueDate}
                  onChange={(e) => setNewStudentDueDate(e.target.value)}
                />
              </div>
            </div>

            <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-[11px] text-blue-900 leading-relaxed">
              Enrolling the student grants them access to scan library desk QRs and creates their monthly fee card.
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <Button variant="ghost" size="sm" type="button" onClick={() => setIsAddStudentOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" disabled={isSubmittingStudent} className="cursor-pointer">
                {isSubmittingStudent ? 'Enrolling...' : 'Complete Enrollment'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* MODAL 5: ADD NEW DESK */}
        <Modal
          isOpen={isAddDeskOpen}
          onClose={() => setIsAddDeskOpen(false)}
          title="Add New Study Desk"
          description="Create a new desk slot and generate its cryptographic QR code sticker."
        >
          <form onSubmit={handleAddDeskSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1">
                Desk Label / Number *
              </label>
              <Input
                type="text"
                placeholder="e.g. Desk 17 or D-17"
                value={newDeskNumber}
                onChange={(e) => setNewDeskNumber(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1">
                Library Floor / Zone
              </label>
              <select
                value={newDeskZone}
                onChange={(e) => setNewDeskZone(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Silent Zone (Floor 1)">Silent Zone (Floor 1)</option>
                <option value="Discussion & Laptop Zone (Floor 2)">Discussion &amp; Laptop Zone (Floor 2)</option>
                <option value="Reserved Cubicles (Floor 3)">Reserved Cubicles (Floor 3)</option>
              </select>
            </div>

            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-900 leading-relaxed">
              Creating this desk automatically generates its unique QR token and makes it available on the live map and in the Printable QR Stickers tab.
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <Button variant="ghost" size="sm" type="button" onClick={() => setIsAddDeskOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" disabled={isSubmittingDesk} className="cursor-pointer">
                {isSubmittingDesk ? 'Creating...' : 'Create Desk & QR'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}

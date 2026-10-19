'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Edit2,
  Trash2,
  UserCheck2,
  UserX,
  Calendar,
  Send,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getDemoStore, subscribeToStore, DEFAULT_LIBRARY_SETTINGS, getFeeDueDateStatus } from '@/lib/store/demo-store';
import { Seat, Profile, AttendanceSession, FeeRecord, PaymentMode, StudentStatus } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { QRCodeDisplay } from '@/components/qr-code-display';

export default function AdminPortalPage() {
  const router = useRouter();
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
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

  // Auto-reminders state
  const [isAutoReminding, setIsAutoReminding] = useState(false);
  const [sendingFeeId, setSendingFeeId] = useState<string | null>(null);

  // Student history modal
  const [selectedStudent, setSelectedStudent] = useState<Profile | null>(null);
  const [isStudentHistoryOpen, setIsStudentHistoryOpen] = useState(false);

  // Student filtering & control state
  const [studentStatusFilter, setStudentStatusFilter] = useState<'all' | 'active' | 'disabled' | 'closed'>('all');

  // Edit Student modal state
  const [isEditStudentOpen, setIsEditStudentOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Profile | null>(null);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [editForm, setEditForm] = useState<{
    full_name: string;
    email: string;
    phone: string;
    monthly_fee: string;
    renewal_day: string;
    status: StudentStatus;
    admission_date: string;
    due_date: string;
    notes: string;
  }>({
    full_name: '',
    email: '',
    phone: '',
    monthly_fee: '800',
    renewal_day: '1',
    status: 'active',
    admission_date: '',
    due_date: '',
    notes: '',
  });

  // Delete Student modal state
  const [isDeleteStudentOpen, setIsDeleteStudentOpen] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState<Profile | null>(null);
  const [isSubmittingDelete, setIsSubmittingDelete] = useState(false);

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
  const [newStudentRenewalDay, setNewStudentRenewalDay] = useState('');
  const [newStudentNotes, setNewStudentNotes] = useState('');

  // Add Desk modal state
  const [isAddDeskOpen, setIsAddDeskOpen] = useState(false);
  const [isSubmittingDesk, setIsSubmittingDesk] = useState(false);
  const [newDeskNumber, setNewDeskNumber] = useState('');
  const [newDeskZone, setNewDeskZone] = useState('Silent Zone (Floor 1)');

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 5000);
  };

  // Auth guard: only admins can view this page
  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient();
      if (supabase) {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('role')
              .eq('id', user.id)
              .maybeSingle();
            if (profile?.role === 'admin') {
              setIsAuthorized(true);
              setIsAuthLoading(false);
              return;
            } else if (profile) {
              // Authenticated but not admin
              router.replace('/student');
              return;
            }
          }
        } catch {
          // fall through to demo store
        }
      }
      // Demo store check
      const store = getDemoStore();
      const user = store.getCurrentUser();
      if (user?.role === 'admin') {
        setIsAuthorized(true);
      } else if (user) {
        router.replace('/student');
        return;
      } else {
        router.replace('/auth/login?next=/admin');
        return;
      }
      setIsAuthLoading(false);
    };
    checkAuth();
  }, [router]);

  const sync = useCallback(async () => {
    const store = getDemoStore();
    const localData = store.getData();
    const supabase = createClient();

    if (supabase) {
      try {
        const [profilesRes, seatsRes, feesRes, sessionsRes] = await Promise.all([
          supabase.from('profiles').select('*').order('created_at', { ascending: false }),
          supabase.from('seats').select('*').order('seat_number'),
          supabase.from('fee_records').select('*').order('created_at', { ascending: false }),
          supabase.from('attendance_sessions').select('*').order('check_in', { ascending: false }),
        ]);

        // 1. Merge Profiles: filter out deleted, prioritize local edits over stale DB records
        const dbProfiles: Profile[] = profilesRes.data || [];
        const mergedProfiles: Profile[] = [];

        for (const dp of dbProfiles) {
          if (store.isStudentDeleted(dp.id)) continue;
          const matchingLocal = localData.profiles.find(
            (p) => p.id === dp.id || p.email.toLowerCase() === dp.email.toLowerCase()
          );
          if (matchingLocal) {
            mergedProfiles.push({ ...dp, ...matchingLocal });
          } else {
            mergedProfiles.push(dp);
          }
        }

        // Add any local-only enrolled profiles
        for (const lp of localData.profiles) {
          if (store.isStudentDeleted(lp.id)) continue;
          if (!mergedProfiles.some((p) => p.id === lp.id || p.email.toLowerCase() === lp.email.toLowerCase())) {
            mergedProfiles.push(lp);
          }
        }
        setProfiles(mergedProfiles);

        // 2. Merge Seats
        const dbSeats: Seat[] = seatsRes.data || [];
        const mergedSeats = [...dbSeats];
        for (const ls of localData.seats) {
          if (!mergedSeats.some((s) => s.id === ls.id || s.seat_number.toLowerCase() === ls.seat_number.toLowerCase())) {
            mergedSeats.push(ls);
          }
        }
        // Vacate seat if assigned to deleted student
        mergedSeats.forEach((s) => {
          if (s.current_user_id && store.isStudentDeleted(s.current_user_id)) {
            s.status = 'vacant';
            s.current_user_id = null;
            s.current_user_name = null;
            s.current_user_email = null;
          }
        });
        setSeats(mergedSeats);
        if (selectedSeat) {
          const updated = mergedSeats.find((s) => s.id === selectedSeat.id);
          if (updated) setSelectedSeat(updated);
        }

        // 3. Merge Fees: exclude deleted students and merge local status
        const dbFees: FeeRecord[] = (feesRes.data || []).filter((f: FeeRecord) => !store.isStudentDeleted(f.user_id));
        const mergedFees: FeeRecord[] = [];
        for (const df of dbFees) {
          const matchingLocal = localData.fees.find((f) => f.id === df.id);
          if (matchingLocal) {
            mergedFees.push({ ...df, ...matchingLocal });
          } else {
            mergedFees.push(df);
          }
        }
        for (const lf of localData.fees) {
          if (store.isStudentDeleted(lf.user_id)) continue;
          if (!mergedFees.some((f) => f.id === lf.id)) {
            mergedFees.push(lf);
          }
        }
        setFees(mergedFees);

        // 4. Merge Sessions: exclude deleted students
        const dbSessions: AttendanceSession[] = (sessionsRes.data || []).filter(
          (s: AttendanceSession) => !store.isStudentDeleted(s.user_id)
        );
        const mergedSessions = [...dbSessions];
        for (const ls of localData.sessions) {
          if (store.isStudentDeleted(ls.user_id)) continue;
          if (!mergedSessions.some((s) => s.id === ls.id)) {
            mergedSessions.push(ls);
          }
        }
        setSessions(mergedSessions);
        return;
      } catch (err) {
        console.warn('Supabase admin sync error:', err);
      }
    }

    // Pure local fallback
    setSeats(localData.seats);
    setProfiles(localData.profiles);
    setFees(localData.fees);
    setSessions(localData.sessions);

    if (selectedSeat) {
      const updated = localData.seats.find((s) => s.id === selectedSeat.id);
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
    const dueDate = newStudentDueDate || new Date(Date.now() + 30 * 86400 * 1000).toISOString().split('T')[0];
    const renewalDay = newStudentRenewalDay ? Number(newStudentRenewalDay) : new Date(dueDate).getDate();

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
            notes: newStudentNotes ? `Admission: ${newStudentNotes}` : 'Initial admission fee record',
          });
        } else {
          console.warn('Supabase profile insert error:', profileErr);
          if (profileErr.code === '42501' || profileErr.message?.includes('violates row-level security')) {
            showToast('Note: Run migration 002 in Supabase SQL editor for cloud DB sync. Saved locally.', 'info');
          }
        }
      }

      // Also save to active application store with the exact same UUID and fields
      const store = getDemoStore();
      store.enrollStudent({
        id: studentId,
        full_name: studentName,
        email: studentEmail,
        phone: studentPhone,
        monthly_fee: feeAmount,
        due_date: dueDate,
        renewal_day: renewalDay,
        status: 'active',
        notes: newStudentNotes,
      });

      await sync();

      showToast(`Student ${studentName} enrolled successfully!`);
      setIsAddStudentOpen(false);
      setNewStudentName('');
      setNewStudentEmail('');
      setNewStudentPhone('');
      setNewStudentFee('800');
      setNewStudentDueDate('');
      setNewStudentRenewalDay('');
      setNewStudentNotes('');
    } catch (err: any) {
      showToast(err.message || 'Failed to enroll student', 'error');
    } finally {
      setIsSubmittingStudent(false);
    }
  };

  // Quick Student Status Toggle (Active / Disabled / Closed)
  const handleToggleStudentStatus = async (studentId: string, newStatus: StudentStatus) => {
    try {
      const supabase = createClient();
      if (supabase) {
        try {
          await supabase.from('profiles').update({ status: newStatus }).eq('id', studentId);
        } catch (err) {
          console.warn('Supabase status toggle error:', err);
        }
      }
      const store = getDemoStore();
      store.toggleStudentStatus(studentId, newStatus);
      await sync();
      showToast(`Student status updated to ${newStatus.toUpperCase()}`);
    } catch (err: any) {
      showToast(err.message || 'Failed to update student status', 'error');
    }
  };

  // Open Edit Student Modal
  const handleOpenEditStudent = (student: Profile) => {
    setEditingStudent(student);
    const existingFee = fees.find((f) => f.user_id === student.id && f.status === 'pending');
    setEditForm({
      full_name: student.full_name,
      email: student.email,
      phone: student.phone || '',
      monthly_fee: String(student.monthly_fee ?? 800),
      renewal_day: String(student.renewal_day || (existingFee ? new Date(existingFee.due_date).getDate() : 1)),
      status: student.status || 'active',
      admission_date: student.admission_date || student.created_at?.split('T')[0] || '',
      due_date: existingFee?.due_date || '',
      notes: student.notes || '',
    });
    setIsEditStudentOpen(true);
  };

  // Submit Edit Student
  const handleEditStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setIsSubmittingEdit(true);
    try {
      const updates = {
        full_name: editForm.full_name.trim(),
        email: editForm.email.trim().toLowerCase(),
        phone: editForm.phone.trim(),
        monthly_fee: Number(editForm.monthly_fee) || 800,
        renewal_day: Number(editForm.renewal_day) || 1,
        status: editForm.status,
        admission_date: editForm.admission_date,
        due_date: editForm.due_date,
        notes: editForm.notes.trim(),
      };

      const supabase = createClient();
      if (supabase) {
        try {
          await supabase.from('profiles').update({
            full_name: updates.full_name,
            email: updates.email,
            phone: updates.phone || null,
            monthly_fee: updates.monthly_fee,
            status: updates.status,
            renewal_day: updates.renewal_day,
            admission_date: updates.admission_date || null,
            notes: updates.notes || null,
          }).eq('id', editingStudent.id);

          // Update pending fee record
          await supabase.from('fee_records').update({
            user_name: updates.full_name,
            user_email: updates.email,
            user_phone: updates.phone || null,
            amount: updates.monthly_fee,
            due_date: updates.due_date,
          }).eq('user_id', editingStudent.id).eq('status', 'pending');
        } catch (err) {
          console.warn('Supabase student update error:', err);
        }
      }

      const store = getDemoStore();
      store.updateStudent(editingStudent.id, updates);
      await sync();
      setIsEditStudentOpen(false);
      showToast(`Student ${updates.full_name} updated successfully!`);
    } catch (err: any) {
      showToast(err.message || 'Failed to update student', 'error');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  // Open Delete Student Modal
  const handleOpenDeleteStudent = (student: Profile) => {
    setDeletingStudent(student);
    setIsDeleteStudentOpen(true);
  };

  // Submit Delete Student
  const handleDeleteStudentSubmit = async () => {
    if (!deletingStudent) return;
    setIsSubmittingDelete(true);
    try {
      const supabase = createClient();
      if (supabase) {
        try {
          // Delete child records first to satisfy relational foreign key constraints
          await supabase.from('attendance_sessions').delete().eq('user_id', deletingStudent.id);
          await supabase.from('fee_records').delete().eq('user_id', deletingStudent.id);
          await supabase.from('seats').update({
            status: 'vacant',
            current_user_id: null,
            current_user_name: null,
            current_user_email: null,
            session_started_at: null,
            break_started_at: null,
          }).eq('current_user_id', deletingStudent.id);
          await supabase.from('profiles').delete().eq('id', deletingStudent.id);
        } catch (err) {
          console.warn('Supabase student delete error:', err);
        }
      }

      const store = getDemoStore();
      store.deleteStudent(deletingStudent.id);
      await sync();
      setIsDeleteStudentOpen(false);
      showToast(`Student ${deletingStudent.full_name} deleted successfully.`);
    } catch (err: any) {
      showToast(err.message || 'Failed to delete student', 'error');
    } finally {
      setIsSubmittingDelete(false);
      setDeletingStudent(null);
    }
  };

  // Batch Auto-Dispatch Daily Reminders for Last 7 Days & Overdue
  const handleAutoDispatchDailyReminders = async () => {
    const dueSoonOrOverdueFees = fees.filter((f) => {
      if (f.status === 'paid') return false;
      const status = getFeeDueDateStatus(f.due_date);
      return status.daysRemaining <= 7;
    });

    if (dueSoonOrOverdueFees.length === 0) {
      showToast('All fees are up to date! No students due within 7 days or overdue.', 'info');
      return;
    }

    setIsAutoReminding(true);
    let successCount = 0;
    const store = getDemoStore();

    try {
      for (const fee of dueSoonOrOverdueFees) {
        try {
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
            successCount++;
          }
        } catch (err) {
          console.warn('Batch reminder error for', fee.user_email, err);
        }
      }
      await sync();
      showToast(`Successfully dispatched daily reminders to ${successCount} student(s)!`, 'success');
    } finally {
      setIsAutoReminding(false);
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
  const activeStudentsCount = studentProfiles.filter((s) => !s.status || s.status === 'active').length;
  const disabledStudentsCount = studentProfiles.filter((s) => s.status === 'disabled').length;
  const closedStudentsCount = studentProfiles.filter((s) => s.status === 'closed').length;

  const filteredStudents = studentProfiles.filter((s) => {
    const matchesSearch =
      s.full_name.toLowerCase().includes(searchStudentQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchStudentQuery.toLowerCase()) ||
      (s.phone || '').includes(searchStudentQuery);

    if (!matchesSearch) return false;

    const currentStatus = s.status || 'active';
    if (studentStatusFilter === 'all') return true;
    return currentStatus === studentStatusFilter;
  });

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-gray-50/70 pb-20 pt-16 flex flex-col items-center justify-center">
        <div className="flex flex-col items-center gap-3 animate-pulse">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-400 flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-emerald-500/30">
            Q
          </div>
          <p className="text-sm font-bold text-gray-800">Verifying Admin Access...</p>
          <div className="w-48 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div className="w-full h-full bg-emerald-600 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-50/70 pb-20 pt-16 flex flex-col items-center justify-center px-4">
        <div className="p-8 bg-white border border-gray-200 rounded-3xl shadow-sm text-center max-w-md space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-gray-900">Admin Authorization Required</h2>
          <p className="text-xs text-gray-500 leading-relaxed">
            This portal is restricted to library administrators. You will be redirected to the student dashboard.
          </p>
          <Link href="/student" className="inline-block pt-2">
            <Button variant="primary" size="sm">Go to Student Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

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

          {/* Quick tab switcher with smooth horizontal scroll on mobile */}
          <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-gray-200 shadow-xs overflow-x-auto scrollbar-none w-full sm:w-auto">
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
            {/* Auto-Reminder Banner */}
            {(() => {
              const dueSoonOrOverdueFees = fees.filter((f) => {
                if (f.status === 'paid') return false;
                const status = getFeeDueDateStatus(f.due_date);
                return status.daysRemaining <= 7;
              });

              return (
                <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-200 rounded-2xl p-4.5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 text-sm flex items-center gap-2">
                        <span>Daily Fee Reminder Automation (Last 7 Days &amp; Overdue)</span>
                        <span className="bg-amber-200 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                          {dueSoonOrOverdueFees.length} Pending
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        Automatically scans for students whose fee renewal is due within the last 7 days or overdue. Dispatches instant personalized HTML emails with library UPI QR codes.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleAutoDispatchDailyReminders}
                    disabled={isAutoReminding || dueSoonOrOverdueFees.length === 0}
                    className="bg-amber-600 hover:bg-amber-700 text-white shadow-sm shrink-0 gap-1.5 cursor-pointer font-bold whitespace-nowrap"
                  >
                    {isAutoReminding ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Dispatching Reminders...
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Auto-Dispatch Daily Reminders ({dueSoonOrOverdueFees.length})
                      </>
                    )}
                  </Button>
                </div>
              );
            })()}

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
                        filteredFees.map((fee) => {
                          const dueStatus = getFeeDueDateStatus(fee.due_date);

                          return (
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
                              <td className="py-3.5 px-3">
                                <div className="font-semibold text-gray-900">{fee.due_date}</div>
                                {fee.status !== 'paid' && (
                                  <div className="mt-1">
                                    <span
                                      className={`inline-flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                        dueStatus.isOverdue
                                          ? 'bg-rose-100 text-rose-800'
                                          : dueStatus.isDueToday
                                          ? 'bg-amber-100 text-amber-900 animate-pulse'
                                          : dueStatus.isDueSoon
                                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                          : 'bg-gray-100 text-gray-600'
                                      }`}
                                    >
                                      {dueStatus.label}
                                    </span>
                                  </div>
                                )}
                                {fee.last_reminder_sent_at && (
                                  <div className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                                    <Mail className="w-2.5 h-2.5" />
                                    Sent {new Date(fee.last_reminder_sent_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                  </div>
                                )}
                              </td>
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
                                      className="text-xs cursor-pointer"
                                    >
                                      Mark as Paid
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={async () => {
                                        setSendingFeeId(fee.id);
                                        try {
                                          await handleSendReminder(fee);
                                          await sync();
                                        } finally {
                                          setSendingFeeId(null);
                                        }
                                      }}
                                      disabled={sendingFeeId === fee.id}
                                      className="text-xs gap-1 cursor-pointer"
                                      title="Send instant HTML email via Nodemailer"
                                    >
                                      {sendingFeeId === fee.id ? (
                                        <RefreshCw className="w-3 h-3 animate-spin text-amber-600" />
                                      ) : (
                                        <Mail className="w-3 h-3 text-amber-600" />
                                      )}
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

        {/* TAB 3: ENROLLED STUDENTS & COMPLETE CONTROL */}
        {activeTab === 'students' && (
          <div className="space-y-6">
            <Card className="shadow-xs">
              <CardHeader className="flex flex-col gap-4 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-lg font-bold text-gray-900">
                      Enrolled Students &amp; Account Control
                    </CardTitle>
                    <CardDescription className="text-xs text-gray-500">
                      Full administrative control: Edit profiles, manage monthly fee renewal dates, disable/enable accounts, or mark as closed.
                    </CardDescription>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3" />
                      <Input
                        placeholder="Search by name, email, or phone..."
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
                </div>

                {/* Status Filter Tabs */}
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100 flex-wrap">
                  <span className="text-xs font-semibold text-gray-500 mr-1">Filter by Status:</span>
                  {(
                    [
                      { id: 'all', label: 'All Students', count: studentProfiles.length },
                      { id: 'active', label: 'Active', count: activeStudentsCount },
                      { id: 'disabled', label: 'Disabled / Suspended', count: disabledStudentsCount },
                      { id: 'closed', label: 'Closed / Left', count: closedStudentsCount },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStudentStatusFilter(tab.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                        studentStatusFilter === tab.id
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                          studentStatusFilter === tab.id ? 'bg-emerald-800 text-white' : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  ))}
                </div>
              </CardHeader>

              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] tracking-wider border-y border-gray-100">
                      <tr>
                        <th className="py-3 px-3 font-semibold">Student Name</th>
                        <th className="py-3 px-3 font-semibold">Contact Info</th>
                        <th className="py-3 px-3 font-semibold">Fee &amp; Renewal Day</th>
                        <th className="py-3 px-3 font-semibold">Account Status</th>
                        <th className="py-3 px-3 font-semibold">Attendance Activity</th>
                        <th className="py-3 px-3 font-semibold text-right">Student Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-700">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-xs text-gray-500">
                            <div className="flex flex-col items-center justify-center gap-2">
                              <Users className="w-8 h-8 text-gray-300" />
                              <span className="font-semibold text-gray-700">No students match filter criteria</span>
                              <span className="text-[11px] text-gray-400">
                                {searchStudentQuery ? 'Try adjusting your search terms.' : 'Click "Enroll New Student" above to onboard your students.'}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((st) => {
                          const userSessions = sessions.filter((s) => s.user_id === st.id);
                          const totalMins = userSessions.reduce((a, b) => {
                            if (b.total_minutes) return a + b.total_minutes;
                            if (b.check_in && !b.check_out) {
                              return a + Math.max(1, Math.round((Date.now() - new Date(b.check_in).getTime()) / 60000));
                            }
                            return a;
                          }, 0);
                          const hoursFormatted = totalMins >= 60 ? `${(totalMins / 60).toFixed(1)} hrs` : `${totalMins} mins`;
                          const status = st.status || 'active';
                          const renewalDay = st.renewal_day || 1;

                          return (
                            <tr key={st.id} className="hover:bg-gray-50/80 transition-colors">
                              <td className="py-3.5 px-3">
                                <div className="font-bold text-gray-900 text-sm">{st.full_name}</div>
                                {st.admission_date && (
                                  <div className="text-[10px] text-gray-400">
                                    Enrolled: {st.admission_date}
                                  </div>
                                )}
                                {st.notes && (
                                  <div className="text-[10px] text-gray-500 italic mt-0.5 line-clamp-1 max-w-[200px]">
                                    Note: {st.notes}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-3">
                                <div className="font-mono text-gray-700 text-xs">{st.email}</div>
                                <div className="text-[10px] text-gray-400 mt-0.5">{st.phone || 'No phone'}</div>
                              </td>
                              <td className="py-3.5 px-3">
                                <div className="font-extrabold text-gray-900">₹{st.monthly_fee ?? 800}/mo</div>
                                <div className="text-[10px] text-emerald-800 font-semibold mt-0.5 flex items-center gap-1">
                                  <Calendar className="w-2.5 h-2.5" />
                                  Renews on day {renewalDay}
                                </div>
                              </td>
                              <td className="py-3.5 px-3">
                                <div className="flex items-center gap-2">
                                  <select
                                    value={status}
                                    onChange={(e) => handleToggleStudentStatus(st.id, e.target.value as StudentStatus)}
                                    className={`text-[11px] font-bold py-1 px-2 rounded-lg border focus:outline-none transition cursor-pointer ${
                                      status === 'active'
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                        : status === 'disabled'
                                        ? 'bg-amber-50 text-amber-900 border-amber-300'
                                        : 'bg-rose-50 text-rose-800 border-rose-300'
                                    }`}
                                  >
                                    <option value="active">Active (Permitted)</option>
                                    <option value="disabled">Disabled (Suspended)</option>
                                    <option value="closed">Closed (Left)</option>
                                  </select>
                                </div>
                              </td>
                              <td className="py-3.5 px-3">
                                <div className="font-bold text-emerald-800">{hoursFormatted}</div>
                                <div className="text-[10px] text-gray-400">{userSessions.length} total sessions</div>
                              </td>
                              <td className="py-3.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedStudent(st);
                                    setIsStudentHistoryOpen(true);
                                  }}
                                  className="text-xs cursor-pointer"
                                  title="View complete check-in history"
                                >
                                  History
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleOpenEditStudent(st)}
                                  className="text-xs gap-1 cursor-pointer"
                                  title="Edit student profile, fee, or renewal date"
                                >
                                  <Edit2 className="w-3 h-3 text-blue-600" />
                                  Edit
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleOpenDeleteStudent(st)}
                                  className="text-xs gap-1 border-rose-200 text-rose-700 hover:bg-rose-50 hover:border-rose-300 cursor-pointer"
                                  title="Delete student record"
                                >
                                  <Trash2 className="w-3 h-3 text-rose-600" />
                                  Delete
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
          description="Register a new student, assign their monthly fee, and set up their renewal date."
          maxWidth="lg"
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                  First Due Date
                </label>
                <Input
                  type="date"
                  value={newStudentDueDate}
                  onChange={(e) => setNewStudentDueDate(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Renewal Day (1-31)
                </label>
                <Input
                  type="number"
                  min="1"
                  max="31"
                  placeholder="e.g. 15"
                  value={newStudentRenewalDay}
                  onChange={(e) => setNewStudentRenewalDay(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1">
                Admission Notes / Remarks (Optional)
              </label>
              <Textarea
                placeholder="e.g. Preparing for UPSC, preferred seat near power outlet"
                value={newStudentNotes}
                onChange={(e) => setNewStudentNotes(e.target.value)}
              />
            </div>

            <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-[11px] text-blue-900 leading-relaxed">
              Enrolling the student grants them immediate access to scan desk QRs and generates their monthly billing card.
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <Button variant="ghost" size="sm" type="button" onClick={() => setIsAddStudentOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" disabled={isSubmittingStudent} className="cursor-pointer font-bold">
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

        {/* MODAL 6: EDIT STUDENT DETAILS */}
        {editingStudent && (
          <Modal
            isOpen={isEditStudentOpen}
            onClose={() => setIsEditStudentOpen(false)}
            title={`Edit Student: ${editingStudent.full_name}`}
            description="Update student contact info, monthly fee, renewal date, or enable/disable account."
            maxWidth="lg"
          >
            <form onSubmit={handleEditStudentSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Full Name *
                </label>
                <Input
                  type="text"
                  value={editForm.full_name}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, full_name: e.target.value }))}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Email Address *
                  </label>
                  <Input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Phone Number (WhatsApp)
                  </label>
                  <Input
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Monthly Fee (₹)
                  </label>
                  <Input
                    type="number"
                    value={editForm.monthly_fee}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, monthly_fee: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Renewal Day (1-31)
                  </label>
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    value={editForm.renewal_day}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, renewal_day: e.target.value }))}
                    required
                  />
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Account Status
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, status: e.target.value as StudentStatus }))}
                    className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="active">Active (Permitted)</option>
                    <option value="disabled">Disabled (Suspended)</option>
                    <option value="closed">Closed (Left)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Admission Date
                  </label>
                  <Input
                    type="date"
                    value={editForm.admission_date}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, admission_date: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Current / Next Due Date
                  </label>
                  <Input
                    type="date"
                    value={editForm.due_date}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, due_date: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Admin Notes / Remarks
                </label>
                <Textarea
                  placeholder="e.g. Locker assigned #12, morning shift, fee concession"
                  value={editForm.notes}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, notes: e.target.value }))}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <Button variant="ghost" size="sm" type="button" onClick={() => setIsEditStudentOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" disabled={isSubmittingEdit} className="cursor-pointer font-bold">
                  {isSubmittingEdit ? 'Saving Changes...' : 'Save Student Changes'}
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* MODAL 7: DELETE STUDENT CONFIRMATION */}
        {deletingStudent && (
          <Modal
            isOpen={isDeleteStudentOpen}
            onClose={() => setIsDeleteStudentOpen(false)}
            title="Delete Student Record"
            description="Are you sure you want to permanently delete this student?"
          >
            <div className="space-y-4">
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-900 leading-relaxed">
                  <div className="font-bold text-sm text-rose-950 mb-1">
                    Permanently Delete {deletingStudent.full_name}?
                  </div>
                  This will immediately vacate any study desk held by this student, purge their attendance sessions, and remove their fee records. This action cannot be undone.
                </div>
              </div>

              <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs space-y-1">
                <div><span className="text-gray-500 font-semibold">Student Name:</span> <span className="font-bold text-gray-900">{deletingStudent.full_name}</span></div>
                <div><span className="text-gray-500 font-semibold">Email:</span> <span className="font-mono text-gray-700">{deletingStudent.email}</span></div>
                <div><span className="text-gray-500 font-semibold">Monthly Fee:</span> <span className="font-bold text-gray-900">₹{deletingStudent.monthly_fee ?? 800}</span></div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <Button variant="ghost" size="sm" onClick={() => setIsDeleteStudentOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleDeleteStudentSubmit}
                  disabled={isSubmittingDelete}
                  className="cursor-pointer font-bold"
                >
                  {isSubmittingDelete ? 'Deleting...' : 'Yes, Delete Student'}
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </div>
  );
}

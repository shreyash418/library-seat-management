'use client';

import { Seat, Profile, AttendanceSession, FeeRecord, LibrarySettings } from '../types';

export const DEFAULT_LIBRARY_SETTINGS: LibrarySettings = {
  name: 'QuietStudy Library',
  upi_id: 'quietstudy@upi',
  upi_name: 'QuietStudy Library Admin',
  monthly_default_fee: 800,
  support_email: 'admin@quietstudy.com',
  address: 'Central Library Hall, 2nd Floor, Campus Complex',
};

export const INITIAL_PROFILES: Profile[] = [
  {
    id: 'admin-01',
    email: 'admin@quietstudy.com',
    full_name: 'Dr. Sunita Rao (Admin)',
    role: 'admin',
    phone: '+91 98765 43210',
    monthly_fee: 0,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'student-01',
    email: 'rohan.sharma@example.com',
    full_name: 'Rohan Sharma',
    role: 'student',
    phone: '+91 98111 22334',
    monthly_fee: 800,
    created_at: '2026-08-10T00:00:00Z',
  },
  {
    id: 'student-02',
    email: 'priya.patel@example.com',
    full_name: 'Priya Patel',
    role: 'student',
    phone: '+91 98222 33445',
    monthly_fee: 800,
    created_at: '2026-08-12T00:00:00Z',
  },
  {
    id: 'student-03',
    email: 'aman.verma@example.com',
    full_name: 'Aman Verma',
    role: 'student',
    phone: '+91 98333 44556',
    monthly_fee: 800,
    created_at: '2026-09-01T00:00:00Z',
  },
  {
    id: 'student-04',
    email: 'neha.gupta@example.com',
    full_name: 'Neha Gupta',
    role: 'student',
    phone: '+91 98444 55667',
    monthly_fee: 800,
    created_at: '2026-09-15T00:00:00Z',
  },
];

export const INITIAL_SEATS: Seat[] = [
  {
    id: 'SEAT-01',
    seat_number: 'Desk 01',
    zone: 'Silent Zone (Floor 1)',
    qr_token: 'qr_desk_01_token_77a1',
    status: 'occupied',
    current_user_id: 'student-02',
    current_user_name: 'Priya Patel',
    current_user_email: 'priya.patel@example.com',
    session_started_at: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-02',
    seat_number: 'Desk 02',
    zone: 'Silent Zone (Floor 1)',
    qr_token: 'qr_desk_02_token_88b2',
    status: 'break',
    current_user_id: 'student-03',
    current_user_name: 'Aman Verma',
    current_user_email: 'aman.verma@example.com',
    session_started_at: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    break_started_at: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-03',
    seat_number: 'Desk 03',
    zone: 'Silent Zone (Floor 1)',
    qr_token: 'qr_desk_03_token_99c3',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-04',
    seat_number: 'Desk 04',
    zone: 'Silent Zone (Floor 1)',
    qr_token: 'qr_desk_04_token_11d4',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-05',
    seat_number: 'Desk 05',
    zone: 'Silent Zone (Floor 1)',
    qr_token: 'qr_desk_05_token_22e5',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-06',
    seat_number: 'Desk 06',
    zone: 'Silent Zone (Floor 1)',
    qr_token: 'qr_desk_06_token_33f6',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-07',
    seat_number: 'Desk 07',
    zone: 'Silent Zone (Floor 1)',
    qr_token: 'qr_desk_07_token_44g7',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-08',
    seat_number: 'Desk 08',
    zone: 'Silent Zone (Floor 1)',
    qr_token: 'qr_desk_08_token_55h8',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-09',
    seat_number: 'Desk 09',
    zone: 'Discussion & Laptop Zone (Floor 2)',
    qr_token: 'qr_desk_09_token_66i9',
    status: 'occupied',
    current_user_id: 'student-04',
    current_user_name: 'Neha Gupta',
    current_user_email: 'neha.gupta@example.com',
    session_started_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-10',
    seat_number: 'Desk 10',
    zone: 'Discussion & Laptop Zone (Floor 2)',
    qr_token: 'qr_desk_10_token_77j0',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-11',
    seat_number: 'Desk 11',
    zone: 'Discussion & Laptop Zone (Floor 2)',
    qr_token: 'qr_desk_11_token_88k1',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-12',
    seat_number: 'Desk 12',
    zone: 'Discussion & Laptop Zone (Floor 2)',
    qr_token: 'qr_desk_12_token_99l2',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-13',
    seat_number: 'Desk 13',
    zone: 'Discussion & Laptop Zone (Floor 2)',
    qr_token: 'qr_desk_13_token_00m3',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-14',
    seat_number: 'Desk 14',
    zone: 'Discussion & Laptop Zone (Floor 2)',
    qr_token: 'qr_desk_14_token_11n4',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-15',
    seat_number: 'Desk 15',
    zone: 'Discussion & Laptop Zone (Floor 2)',
    qr_token: 'qr_desk_15_token_22o5',
    status: 'vacant',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
  {
    id: 'SEAT-16',
    seat_number: 'Desk 16',
    zone: 'Discussion & Laptop Zone (Floor 2)',
    qr_token: 'qr_desk_16_token_33p6',
    status: 'maintenance',
    current_user_id: null,
    current_user_name: null,
    current_user_email: null,
    session_started_at: null,
    break_started_at: null,
    updated_at: new Date().toISOString(),
  },
];

export const INITIAL_FEES: FeeRecord[] = [
  {
    id: 'fee-01',
    user_id: 'student-01',
    user_name: 'Rohan Sharma',
    user_email: 'rohan.sharma@example.com',
    user_phone: '+91 98111 22334',
    amount: 800,
    month_year: 'October 2026',
    due_date: '2026-10-25',
    status: 'pending',
    payment_mode: null,
    transaction_ref: null,
    receipt_number: null,
    notes: null,
    paid_at: null,
    last_reminder_sent_at: null,
  },
  {
    id: 'fee-02',
    user_id: 'student-02',
    user_name: 'Priya Patel',
    user_email: 'priya.patel@example.com',
    user_phone: '+91 98222 33445',
    amount: 800,
    month_year: 'October 2026',
    due_date: '2026-10-05',
    status: 'paid',
    payment_mode: 'upi',
    transaction_ref: 'UPI/62910481920/AXIS',
    receipt_number: 'RCPT-2026-1002',
    notes: 'Paid via GPay to library UPI ID',
    paid_at: '2026-10-04T11:20:00Z',
    last_reminder_sent_at: null,
  },
  {
    id: 'fee-03',
    user_id: 'student-03',
    user_name: 'Aman Verma',
    user_email: 'aman.verma@example.com',
    user_phone: '+91 98333 44556',
    amount: 800,
    month_year: 'October 2026',
    due_date: '2026-10-10',
    status: 'overdue',
    payment_mode: null,
    transaction_ref: null,
    receipt_number: null,
    notes: 'Reminder requested',
    paid_at: null,
    last_reminder_sent_at: '2026-10-12T09:00:00Z',
  },
  {
    id: 'fee-04',
    user_id: 'student-04',
    user_name: 'Neha Gupta',
    user_email: 'neha.gupta@example.com',
    user_phone: '+91 98444 55667',
    amount: 800,
    month_year: 'October 2026',
    due_date: '2026-10-28',
    status: 'pending',
    payment_mode: null,
    transaction_ref: null,
    receipt_number: null,
    notes: null,
    paid_at: null,
    last_reminder_sent_at: null,
  },
];

export const INITIAL_SESSIONS: AttendanceSession[] = [
  {
    id: 'session-01',
    seat_id: 'SEAT-01',
    seat_number: 'Desk 01',
    user_id: 'student-02',
    user_name: 'Priya Patel',
    user_email: 'priya.patel@example.com',
    check_in: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
    check_out: null,
    break_minutes: 0,
    status: 'active',
  },
  {
    id: 'session-02',
    seat_id: 'SEAT-02',
    seat_number: 'Desk 02',
    user_id: 'student-03',
    user_name: 'Aman Verma',
    user_email: 'aman.verma@example.com',
    check_in: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    check_out: null,
    break_minutes: 12,
    status: 'break',
  },
  {
    id: 'session-03',
    seat_id: 'SEAT-09',
    seat_number: 'Desk 09',
    user_id: 'student-04',
    user_name: 'Neha Gupta',
    user_email: 'neha.gupta@example.com',
    check_in: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    check_out: null,
    break_minutes: 0,
    status: 'active',
  },
  {
    id: 'session-04',
    seat_id: 'SEAT-03',
    seat_number: 'Desk 03',
    user_id: 'student-01',
    user_name: 'Rohan Sharma',
    user_email: 'rohan.sharma@example.com',
    check_in: new Date(Date.now() - 300 * 60 * 1000).toISOString(),
    check_out: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    break_minutes: 15,
    total_minutes: 180,
    status: 'completed',
  },
  {
    id: 'session-05',
    seat_id: 'SEAT-05',
    seat_number: 'Desk 05',
    user_id: 'student-01',
    user_name: 'Rohan Sharma',
    user_email: 'rohan.sharma@example.com',
    check_in: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    check_out: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
    break_minutes: 20,
    total_minutes: 240,
    status: 'completed',
  },
];

const STORAGE_KEY = 'quietstudy_lib_data_v1';
const CURRENT_USER_KEY = 'quietstudy_current_user_v1';

interface StorageData {
  seats: Seat[];
  profiles: Profile[];
  fees: FeeRecord[];
  sessions: AttendanceSession[];
}

type Listener = () => void;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeToStore(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getStoredData(): StorageData {
  if (typeof window === 'undefined') {
    return {
      seats: INITIAL_SEATS,
      profiles: INITIAL_PROFILES,
      fees: INITIAL_FEES,
      sessions: INITIAL_SESSIONS,
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = {
        seats: INITIAL_SEATS,
        profiles: INITIAL_PROFILES,
        fees: INITIAL_FEES,
        sessions: INITIAL_SESSIONS,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return {
      seats: INITIAL_SEATS,
      profiles: INITIAL_PROFILES,
      fees: INITIAL_FEES,
      sessions: INITIAL_SESSIONS,
    };
  }
}

function saveStoredData(data: StorageData) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    notify();
  }
}

export function getDemoStore() {
  return {
    getData: getStoredData,

    getCurrentUser(): Profile {
      if (typeof window === 'undefined') return INITIAL_PROFILES[1]; // Rohan Sharma by default
      const id = localStorage.getItem(CURRENT_USER_KEY);
      const data = getStoredData();
      const found = data.profiles.find((p) => p.id === id);
      return found || data.profiles[1];
    },

    setCurrentUser(user: Profile) {
      if (typeof window !== 'undefined') {
        localStorage.setItem(CURRENT_USER_KEY, user.id);
        notify();
      }
    },

    resetToDefaults() {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
        notify();
      }
    },

    // 1. Atomic Check In
    checkInSeat(seatId: string, userId: string, qrToken?: string) {
      const data = getStoredData();
      const seatIndex = data.seats.findIndex((s) => s.id === seatId);
      if (seatIndex === -1) {
        return { success: false, error: 'Seat not found' };
      }

      const seat = data.seats[seatIndex];
      const user = data.profiles.find((p) => p.id === userId) || {
        id: userId,
        full_name: 'Student',
        email: 'student@example.com',
      };

      if (seat.status === 'maintenance') {
        return { success: false, error: 'This desk is currently under maintenance.' };
      }

      // Check if already checked in to THIS seat
      if ((seat.status === 'occupied' || seat.status === 'break') && seat.current_user_id === userId) {
        return {
          success: true,
          already_checked_in: true,
          seat,
          message: 'You are already seated here.',
        };
      }

      // Check if occupied by another user
      if ((seat.status === 'occupied' || seat.status === 'break') && seat.current_user_id !== userId) {
        return {
          success: false,
          occupied_by_other: true,
          error: 'Seat is already occupied. Please pick a vacant desk.',
          seat,
        };
      }

      // If user had another seat active, auto-vacate it
      data.seats.forEach((s) => {
        if (s.current_user_id === userId && s.id !== seatId) {
          s.status = 'vacant';
          s.current_user_id = null;
          s.current_user_name = null;
          s.current_user_email = null;
          s.session_started_at = null;
          s.break_started_at = null;
        }
      });

      // Close previous sessions
      const nowIso = new Date().toISOString();
      data.sessions.forEach((sess) => {
        if (sess.user_id === userId && (sess.status === 'active' || sess.status === 'break')) {
          sess.status = 'completed';
          sess.check_out = nowIso;
          sess.total_minutes = Math.max(
            1,
            Math.round((new Date(nowIso).getTime() - new Date(sess.check_in).getTime()) / 60000)
          );
        }
      });

      // Update seat
      seat.status = 'occupied';
      seat.current_user_id = userId;
      seat.current_user_name = user.full_name;
      seat.current_user_email = user.email;
      seat.session_started_at = nowIso;
      seat.break_started_at = null;
      seat.updated_at = nowIso;

      // Add session
      const newSession: AttendanceSession = {
        id: `sess-${Date.now()}`,
        seat_id: seat.id,
        seat_number: seat.seat_number,
        user_id: userId,
        user_name: user.full_name,
        user_email: user.email,
        check_in: nowIso,
        check_out: null,
        break_minutes: 0,
        status: 'active',
      };
      data.sessions.unshift(newSession);

      saveStoredData(data);
      return {
        success: true,
        message: 'Checked in successfully!',
        seat,
        session: newSession,
      };
    },

    // 2. Step Out / Break (30 min reservation)
    stepOutSeat(seatId: string, userId: string) {
      const data = getStoredData();
      const seat = data.seats.find((s) => s.id === seatId);
      if (!seat) return { success: false, error: 'Seat not found' };
      if (seat.current_user_id !== userId) return { success: false, error: 'You are not assigned to this desk.' };

      const nowIso = new Date().toISOString();
      seat.status = 'break';
      seat.break_started_at = nowIso;
      seat.updated_at = nowIso;

      const session = data.sessions.find(
        (sess) => sess.seat_id === seatId && sess.user_id === userId && sess.status === 'active'
      );
      if (session) {
        session.status = 'break';
      }

      saveStoredData(data);
      return { success: true, message: 'Break started. Desk reserved for 30 minutes.', seat };
    },

    // 3. Resume Session
    resumeSeat(seatId: string, userId: string) {
      const data = getStoredData();
      const seat = data.seats.find((s) => s.id === seatId);
      if (!seat) return { success: false, error: 'Seat not found' };
      if (seat.current_user_id !== userId) return { success: false, error: 'You are not assigned to this desk.' };

      const nowIso = new Date().toISOString();
      let breakDuration = 0;
      if (seat.break_started_at) {
        breakDuration = Math.round((new Date(nowIso).getTime() - new Date(seat.break_started_at).getTime()) / 60000);
      }

      seat.status = 'occupied';
      seat.break_started_at = null;
      seat.updated_at = nowIso;

      const session = data.sessions.find(
        (sess) => sess.seat_id === seatId && sess.user_id === userId && sess.status === 'break'
      );
      if (session) {
        session.status = 'active';
        session.break_minutes = (session.break_minutes || 0) + breakDuration;
      }

      saveStoredData(data);
      return { success: true, message: 'Welcome back! Session resumed.', seat };
    },

    // 4. Check Out
    checkOutSeat(seatId: string, userId: string, isAdmin = false) {
      const data = getStoredData();
      const seat = data.seats.find((s) => s.id === seatId);
      if (!seat) return { success: false, error: 'Seat not found' };
      if (!isAdmin && seat.current_user_id !== userId) {
        return { success: false, error: 'You are not assigned to this desk.' };
      }

      const nowIso = new Date().toISOString();
      let totalMinutes = 0;

      // Close session
      const session = data.sessions.find(
        (sess) =>
          sess.seat_id === seatId &&
          (seat.current_user_id ? sess.user_id === seat.current_user_id : true) &&
          (sess.status === 'active' || sess.status === 'break')
      );

      if (session) {
        session.status = 'completed';
        session.check_out = nowIso;
        totalMinutes = Math.max(
          1,
          Math.round((new Date(nowIso).getTime() - new Date(session.check_in).getTime()) / 60000)
        );
        session.total_minutes = totalMinutes;
      }

      // Vacate seat
      seat.status = 'vacant';
      seat.current_user_id = null;
      seat.current_user_name = null;
      seat.current_user_email = null;
      seat.break_started_at = null;
      seat.session_started_at = null;
      seat.updated_at = nowIso;

      saveStoredData(data);
      return {
        success: true,
        message: 'Checked out successfully. Desk is now vacant.',
        totalMinutes,
        seat,
      };
    },

    // 5. Admin Manual Override
    adminOverride(seatId: string, newStatus: Seat['status']) {
      const data = getStoredData();
      const seat = data.seats.find((s) => s.id === seatId);
      if (!seat) return { success: false, error: 'Seat not found' };

      const nowIso = new Date().toISOString();
      if ((newStatus === 'vacant' || newStatus === 'maintenance') && seat.current_user_id) {
        const session = data.sessions.find(
          (sess) => sess.seat_id === seatId && (sess.status === 'active' || sess.status === 'break')
        );
        if (session) {
          session.status = 'completed';
          session.check_out = nowIso;
          session.total_minutes = Math.max(
            1,
            Math.round((new Date(nowIso).getTime() - new Date(session.check_in).getTime()) / 60000)
          );
        }
        seat.current_user_id = null;
        seat.current_user_name = null;
        seat.current_user_email = null;
        seat.break_started_at = null;
        seat.session_started_at = null;
      }

      seat.status = newStatus;
      seat.updated_at = nowIso;

      saveStoredData(data);
      return { success: true, message: `Seat updated to ${newStatus}`, seat };
    },

    // 6. Fee Operations
    markFeePaid(
      feeId: string,
      details: {
        paymentMode: 'cash' | 'upi' | 'card' | 'other';
        transactionRef: string;
        notes?: string;
      }
    ) {
      const data = getStoredData();
      const fee = data.fees.find((f) => f.id === feeId);
      if (!fee) return { success: false, error: 'Fee record not found' };

      const receiptNumber = `RCPT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const nowIso = new Date().toISOString();

      fee.status = 'paid';
      fee.payment_mode = details.paymentMode;
      fee.transaction_ref = details.transactionRef;
      fee.receipt_number = receiptNumber;
      fee.notes = details.notes || null;
      fee.paid_at = nowIso;

      saveStoredData(data);
      return {
        success: true,
        message: 'Payment recorded and receipt generated.',
        fee,
        receiptNumber,
      };
    },

    markReminderSent(feeId: string) {
      const data = getStoredData();
      const fee = data.fees.find((f) => f.id === feeId);
      if (fee) {
        fee.last_reminder_sent_at = new Date().toISOString();
        saveStoredData(data);
      }
    },

    // 7. Student Onboarding (Admin or Self-Registration)
    enrollStudent(payload: {
      full_name: string;
      email: string;
      phone?: string;
      monthly_fee?: number;
      due_date?: string;
    }) {
      const data = getStoredData();
      const existing = data.profiles.find(
        (p) => p.email.toLowerCase() === payload.email.toLowerCase()
      );

      if (existing) {
        return { success: false, error: 'A student with this email already exists.' };
      }

      const newId = `student-${Date.now()}`;
      const feeAmount = payload.monthly_fee || DEFAULT_LIBRARY_SETTINGS.monthly_default_fee;
      const nowIso = new Date().toISOString();

      const newProfile: Profile = {
        id: newId,
        email: payload.email,
        full_name: payload.full_name,
        role: 'student',
        phone: payload.phone || '',
        monthly_fee: feeAmount,
        created_at: nowIso,
      };

      data.profiles.push(newProfile);

      // Create initial fee record for current month
      const currentMonth = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date());
      const dueDate = payload.due_date || new Date(Date.now() + 15 * 86400 * 1000).toISOString().split('T')[0];

      const newFee: FeeRecord = {
        id: `fee-${Date.now()}`,
        user_id: newId,
        user_name: payload.full_name,
        user_email: payload.email,
        user_phone: payload.phone || '',
        amount: feeAmount,
        month_year: currentMonth,
        due_date: dueDate,
        status: 'pending',
        payment_mode: null,
        transaction_ref: null,
        receipt_number: null,
        notes: 'Initial admission fee record',
        paid_at: null,
        last_reminder_sent_at: null,
      };

      data.fees.push(newFee);

      saveStoredData(data);
      return { success: true, message: 'Student enrolled successfully!', profile: newProfile };
    },

    // 8. Add New Desk (Admin)
    addNewSeat(payload: { seat_number: string; zone: string }) {
      const data = getStoredData();
      const seatNumFormatted = payload.seat_number.startsWith('Desk')
        ? payload.seat_number
        : `Desk ${payload.seat_number}`;

      const nextIdNum = data.seats.length + 1;
      const newId = `SEAT-${String(nextIdNum).padStart(2, '0')}`;
      const qrToken = `qr_desk_${nextIdNum}_token_${Math.random().toString(36).substring(2, 8)}`;
      const nowIso = new Date().toISOString();

      const newSeat: Seat = {
        id: newId,
        seat_number: seatNumFormatted,
        zone: payload.zone || 'Silent Zone (Floor 1)',
        qr_token: qrToken,
        status: 'vacant',
        current_user_id: null,
        current_user_name: null,
        current_user_email: null,
        break_started_at: null,
        session_started_at: null,
        updated_at: nowIso,
      };

      data.seats.push(newSeat);
      saveStoredData(data);
      return { success: true, message: `Desk ${newSeat.seat_number} created successfully!`, seat: newSeat };
    },

    // 9. Email/Password Authentication & Registration
    loginWithCredentials(email: string, rolePreference?: 'admin' | 'student') {
      const data = getStoredData();
      const existing = data.profiles.find((p) => p.email.toLowerCase() === email.toLowerCase());

      if (existing) {
        if (typeof window !== 'undefined') {
          localStorage.setItem(CURRENT_USER_KEY, existing.id);
          notify();
        }
        return { success: true, profile: existing };
      }

      // If user doesn't exist yet, auto-create
      const isAdmin = rolePreference === 'admin' || email.toLowerCase().includes('admin');
      const newProfile: Profile = {
        id: `${isAdmin ? 'admin' : 'student'}-${Date.now()}`,
        email,
        full_name: email.split('@')[0].replace('.', ' '),
        role: isAdmin ? 'admin' : 'student',
        monthly_fee: isAdmin ? 0 : 800,
        created_at: new Date().toISOString(),
      };

      data.profiles.push(newProfile);
      if (!isAdmin) {
        const currentMonth = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date());
        data.fees.push({
          id: `fee-${Date.now()}`,
          user_id: newProfile.id,
          user_name: newProfile.full_name,
          user_email: newProfile.email,
          amount: 800,
          month_year: currentMonth,
          due_date: new Date(Date.now() + 15 * 86400 * 1000).toISOString().split('T')[0],
          status: 'pending',
        });
      }

      saveStoredData(data);
      if (typeof window !== 'undefined') {
        localStorage.setItem(CURRENT_USER_KEY, newProfile.id);
        notify();
      }
      return { success: true, profile: newProfile };
    },
  };
}

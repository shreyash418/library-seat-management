import { Seat, Profile, AttendanceSession, FeeRecord, LibrarySettings, StudentStatus } from '../types';

export function getFeeDueDateStatus(dueDateStr: string): {
  daysRemaining: number;
  isOverdue: boolean;
  isDueSoon: boolean; // within 7 days
  isDueToday: boolean;
  label: string;
} {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDateStr);
  due.setHours(0, 0, 0, 0);
  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const abs = Math.abs(diffDays);
    return {
      daysRemaining: diffDays,
      isOverdue: true,
      isDueSoon: false,
      isDueToday: false,
      label: `Overdue by ${abs} ${abs === 1 ? 'day' : 'days'}`,
    };
  } else if (diffDays === 0) {
    return {
      daysRemaining: 0,
      isOverdue: false,
      isDueSoon: true,
      isDueToday: true,
      label: 'Due Today',
    };
  } else if (diffDays <= 7) {
    return {
      daysRemaining: diffDays,
      isOverdue: false,
      isDueSoon: true,
      isDueToday: false,
      label: `Due in ${diffDays} ${diffDays === 1 ? 'day' : 'days'}`,
    };
  } else {
    return {
      daysRemaining: diffDays,
      isOverdue: false,
      isDueSoon: false,
      isDueToday: false,
      label: `Due in ${diffDays} days`,
    };
  }
}

export const DEFAULT_LIBRARY_SETTINGS: LibrarySettings = {
  name: 'QuietStudy Library',
  upi_id: 'quietstudy@upi',
  upi_name: 'QuietStudy Library Admin',
  monthly_default_fee: 800,
  support_email: 'admin@quietstudy.com',
  address: 'Central Library Hall, 2nd Floor, Campus Complex',
};

export const INITIAL_PROFILES: Profile[] = [];

export const INITIAL_SEATS: Seat[] = [];

export const INITIAL_FEES: FeeRecord[] = [];

export const INITIAL_SESSIONS: AttendanceSession[] = [];

const STORAGE_KEY = 'quietstudy_lib_data_v3';
const CURRENT_USER_KEY = 'quietstudy_current_user_v3';


interface StorageData {
  seats: Seat[];
  profiles: Profile[];
  fees: FeeRecord[];
  sessions: AttendanceSession[];
  deletedProfileIds?: string[];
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

  // Purge legacy mock storage versions
  try {
    localStorage.removeItem('quietstudy_lib_data_v1');
    localStorage.removeItem('quietstudy_lib_data_v2');
    localStorage.removeItem('quietstudy_current_user_v1');
  } catch {
    // Ignore in non-browser or sandboxed environments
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

    getCurrentUser(): Profile | null {
      if (typeof window === 'undefined') return null;
      const id = localStorage.getItem(CURRENT_USER_KEY);
      if (!id) return null;
      const data = getStoredData();
      const found = data.profiles.find((p) => p.id === id);
      return found || null;
    },

    setCurrentUser(user: Profile | null) {
      if (typeof window !== 'undefined') {
        if (user) {
          localStorage.setItem(CURRENT_USER_KEY, user.id);
        } else {
          localStorage.removeItem(CURRENT_USER_KEY);
        }
        notify();
      }
    },

    resetToDefaults() {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(CURRENT_USER_KEY);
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
        status: 'active' as StudentStatus,
      };

      if (user && (user.status === 'disabled' || user.status === 'closed')) {
        return {
          success: false,
          error: `Your account is currently ${user.status.toUpperCase()}. Seat check-in is not permitted. Please contact library admin.`,
        };
      }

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

      // Auto-schedule next month's fee renewal cycle
      const student = data.profiles.find((p) => p.id === fee.user_id);
      const studentRenewalDay = student?.renewal_day || (fee.due_date ? new Date(fee.due_date).getDate() : 1);

      const currentDue = fee.due_date ? new Date(fee.due_date) : new Date();
      const nextMonthDate = new Date(currentDue.getFullYear(), currentDue.getMonth() + 1, Math.min(studentRenewalDay, 28));
      const nextMonthYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(nextMonthDate);
      const nextDueDateStr = nextMonthDate.toISOString().split('T')[0];

      const hasNextFee = data.fees.some(
        (f) => f.user_id === fee.user_id && f.month_year === nextMonthYear
      );

      if (!hasNextFee && student?.status !== 'closed') {
        data.fees.unshift({
          id: `fee-${Date.now() + 1}`,
          user_id: fee.user_id,
          user_name: fee.user_name,
          user_email: fee.user_email,
          user_phone: fee.user_phone,
          amount: student?.monthly_fee || fee.amount,
          month_year: nextMonthYear,
          due_date: nextDueDateStr,
          status: 'pending',
          payment_mode: null,
          transaction_ref: null,
          receipt_number: null,
          notes: `Auto-generated renewal for ${nextMonthYear}`,
          paid_at: null,
          last_reminder_sent_at: null,
        });
      }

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

    // 7. Student Management (Enroll, Edit, Delete, Status Toggle)
    enrollStudent(payload: {
      id?: string;
      full_name: string;
      email: string;
      phone?: string;
      monthly_fee?: number;
      due_date?: string;
      renewal_day?: number;
      admission_date?: string;
      notes?: string;
      status?: StudentStatus;
    }) {
      const data = getStoredData();
      const existing = data.profiles.find(
        (p) => p.email.toLowerCase() === payload.email.toLowerCase()
      );

      if (existing) {
        return { success: false, error: 'A student with this email already exists.' };
      }

      const newId = payload.id || `student-${Date.now()}`;
      const feeAmount = payload.monthly_fee ?? DEFAULT_LIBRARY_SETTINGS.monthly_default_fee;
      const nowIso = new Date().toISOString();
      const dueDate = payload.due_date || new Date(Date.now() + 30 * 86400 * 1000).toISOString().split('T')[0];
      const renewalDay = payload.renewal_day || new Date(dueDate).getDate();

      const newProfile: Profile = {
        id: newId,
        email: payload.email,
        full_name: payload.full_name,
        role: 'student',
        phone: payload.phone || '',
        monthly_fee: feeAmount,
        status: payload.status || 'active',
        renewal_day: renewalDay,
        admission_date: payload.admission_date || nowIso.split('T')[0],
        notes: payload.notes || '',
        created_at: nowIso,
      };

      if (data.deletedProfileIds) {
        data.deletedProfileIds = data.deletedProfileIds.filter((id) => id !== newId);
      }

      data.profiles.unshift(newProfile);

      // Create initial fee record for current month
      const currentMonth = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(dueDate));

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
        notes: payload.notes ? `Admission: ${payload.notes}` : 'Initial admission fee record',
        paid_at: null,
        last_reminder_sent_at: null,
      };

      data.fees.unshift(newFee);

      saveStoredData(data);
      return { success: true, message: 'Student enrolled successfully!', profile: newProfile };
    },

    updateStudent(
      studentId: string,
      updates: {
        full_name?: string;
        email?: string;
        phone?: string;
        monthly_fee?: number;
        renewal_day?: number;
        status?: StudentStatus;
        notes?: string;
        admission_date?: string;
        due_date?: string;
      }
    ) {
      const data = getStoredData();
      const profile = data.profiles.find((p) => p.id === studentId);
      if (!profile) return { success: false, error: 'Student not found' };

      if (updates.full_name !== undefined) profile.full_name = updates.full_name.trim();
      if (updates.email !== undefined) profile.email = updates.email.trim().toLowerCase();
      if (updates.phone !== undefined) profile.phone = updates.phone.trim();
      if (updates.monthly_fee !== undefined) profile.monthly_fee = updates.monthly_fee;
      if (updates.renewal_day !== undefined) profile.renewal_day = updates.renewal_day;
      if (updates.notes !== undefined) profile.notes = updates.notes;
      if (updates.admission_date !== undefined) profile.admission_date = updates.admission_date;

      if (updates.status !== undefined) {
        profile.status = updates.status;
        // If disabled or closed, automatically vacate active seat
        if (updates.status === 'disabled' || updates.status === 'closed') {
          data.seats.forEach((seat) => {
            if (seat.current_user_id === studentId) {
              seat.status = 'vacant';
              seat.current_user_id = null;
              seat.current_user_name = null;
              seat.current_user_email = null;
              seat.session_started_at = null;
              seat.break_started_at = null;
              seat.updated_at = new Date().toISOString();
            }
          });
          data.sessions.forEach((sess) => {
            if (sess.user_id === studentId && (sess.status === 'active' || sess.status === 'break')) {
              sess.status = 'completed';
              sess.check_out = new Date().toISOString();
            }
          });
        }
      }

      // Sync name & email into fee records
      data.fees.forEach((f) => {
        if (f.user_id === studentId) {
          if (updates.full_name) f.user_name = updates.full_name.trim();
          if (updates.email) f.user_email = updates.email.trim().toLowerCase();
          if (updates.phone !== undefined) f.user_phone = updates.phone.trim();
          if (f.status === 'pending') {
            if (updates.monthly_fee !== undefined) f.amount = updates.monthly_fee;
            if (updates.due_date) f.due_date = updates.due_date;
          }
        }
      });

      // Sync into seats
      data.seats.forEach((s) => {
        if (s.current_user_id === studentId) {
          if (updates.full_name) s.current_user_name = updates.full_name.trim();
          if (updates.email) s.current_user_email = updates.email.trim().toLowerCase();
        }
      });

      saveStoredData(data);
      return { success: true, message: 'Student details updated successfully!', profile };
    },

    deleteStudent(studentId: string) {
      const data = getStoredData();
      const index = data.profiles.findIndex((p) => p.id === studentId);
      if (index === -1) return { success: false, error: 'Student not found' };

      const removed = data.profiles[index];
      data.profiles.splice(index, 1);

      // Auto-vacate any seat currently occupied by this student
      data.seats.forEach((seat) => {
        if (seat.current_user_id === studentId) {
          seat.status = 'vacant';
          seat.current_user_id = null;
          seat.current_user_name = null;
          seat.current_user_email = null;
          seat.session_started_at = null;
          seat.break_started_at = null;
          seat.updated_at = new Date().toISOString();
        }
      });

      // Close sessions
      data.sessions.forEach((sess) => {
        if (sess.user_id === studentId && (sess.status === 'active' || sess.status === 'break')) {
          sess.status = 'completed';
          sess.check_out = new Date().toISOString();
        }
      });

      // Remove fee records
      data.fees = data.fees.filter((f) => f.user_id !== studentId);

      // Track permanently deleted profile ID to prevent cloud sync resurrection
      if (!data.deletedProfileIds) data.deletedProfileIds = [];
      if (!data.deletedProfileIds.includes(studentId)) {
        data.deletedProfileIds.push(studentId);
      }

      // Clear current user if it was this student
      if (typeof window !== 'undefined') {
        const curr = localStorage.getItem(CURRENT_USER_KEY);
        if (curr === studentId) {
          localStorage.removeItem(CURRENT_USER_KEY);
        }
      }

      saveStoredData(data);
      return { success: true, message: `Student ${removed.full_name} deleted successfully.` };
    },

    isStudentDeleted(studentId: string): boolean {
      const data = getStoredData();
      return Boolean(data.deletedProfileIds?.includes(studentId));
    },

    toggleStudentStatus(studentId: string, status: StudentStatus) {
      return this.updateStudent(studentId, { status });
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
        if (existing.status === 'disabled' || existing.status === 'closed') {
          return {
            success: false,
            error: `Your account is marked as ${existing.status.toUpperCase()}. Login is restricted. Please contact library administration.`,
          };
        }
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

export type UserRole = 'admin' | 'student';

export type StudentStatus = 'active' | 'disabled' | 'closed';

export type SeatStatus = 'vacant' | 'occupied' | 'break' | 'maintenance';

export type FeeStatus = 'paid' | 'pending' | 'overdue';

export type PaymentMode = 'cash' | 'upi' | 'card' | 'other';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  monthly_fee: number;
  avatar_url?: string;
  created_at: string;
  status?: StudentStatus;
  renewal_day?: number;
  admission_date?: string;
  notes?: string;
}

export interface Seat {
  id: string;
  seat_number: string;
  zone: string;
  qr_token: string;
  status: SeatStatus;
  current_user_id?: string | null;
  current_user_name?: string | null;
  current_user_email?: string | null;
  break_started_at?: string | null;
  session_started_at?: string | null;
  updated_at: string;
}

export interface AttendanceSession {
  id: string;
  seat_id: string;
  seat_number?: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  check_in: string;
  check_out?: string | null;
  break_minutes: number;
  total_minutes?: number | null;
  status: 'active' | 'break' | 'completed';
}

export interface FeeRecord {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_phone?: string;
  amount: number;
  month_year: string;
  due_date: string;
  status: FeeStatus;
  payment_mode?: PaymentMode | null;
  transaction_ref?: string | null;
  receipt_number?: string | null;
  notes?: string | null;
  paid_at?: string | null;
  last_reminder_sent_at?: string | null;
}

export interface LibrarySettings {
  name: string;
  upi_id: string;
  upi_name: string;
  monthly_default_fee: number;
  support_email: string;
  address: string;
}

export type EmailType = 'check_in' | 'fee_reminder' | 'payment_receipt';

export interface CheckInEmailPayload {
  toEmail: string;
  studentName: string;
  seatNumber: string;
  checkInTime: string;
  zone?: string;
}

export interface FeeReminderEmailPayload {
  toEmail: string;
  studentName: string;
  dueAmount: number;
  dueDate: string;
  monthYear: string;
  upiId: string;
  upiName: string;
}

export interface PaymentReceiptEmailPayload {
  toEmail: string;
  studentName: string;
  amount: number;
  paymentMode: string;
  transactionRef: string;
  receiptNumber: string;
  paidAt: string;
  monthYear: string;
}

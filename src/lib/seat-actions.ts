'use server';

import { createClient } from './supabase/server';
import { sendCheckInEmail } from './mailer';

export async function checkInSeatAction(seatId: string, userId: string, qrToken?: string) {
  try {
    const supabase = await createClient();
    if (!supabase) {
      return { success: false, error: 'Supabase client not initialized' };
    }

    // Call atomic stored procedure with row-level lock
    const { data, error } = await supabase.rpc('check_in_seat', {
      p_seat_id: seatId,
      p_user_id: userId,
      p_qr_token: qrToken || null,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // Trigger check-in confirmation email if allocation succeeded
    if (data?.success && !data?.already_checked_in && data?.user_email) {
      try {
        await sendCheckInEmail({
          toEmail: data.user_email,
          studentName: data.user_name || 'Student',
          seatNumber: data.seat_number || seatId,
          checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          zone: data.zone,
        });
      } catch (e) {
        console.error('Check-in email delivery error:', e);
      }
    }

    return data;
  } catch (err: unknown) {
    const e = err as Error;
    return { success: false, error: e.message || 'Server check-in error' };
  }
}

export async function stepOutSeatAction(seatId: string, userId: string) {
  try {
    const supabase = await createClient();
    if (!supabase) return { success: false, error: 'Supabase client not initialized' };

    const { data, error } = await supabase.rpc('step_out_seat', {
      p_seat_id: seatId,
      p_user_id: userId,
    });

    if (error) return { success: false, error: error.message };
    return data;
  } catch (err: unknown) {
    const e = err as Error;
    return { success: false, error: e.message || 'Server step-out error' };
  }
}

export async function resumeSeatAction(seatId: string, userId: string) {
  try {
    const supabase = await createClient();
    if (!supabase) return { success: false, error: 'Supabase client not initialized' };

    const { data, error } = await supabase.rpc('resume_seat', {
      p_seat_id: seatId,
      p_user_id: userId,
    });

    if (error) return { success: false, error: error.message };
    return data;
  } catch (err: unknown) {
    const e = err as Error;
    return { success: false, error: e.message || 'Server resume error' };
  }
}

export async function checkOutSeatAction(seatId: string, userId: string, isAdmin: boolean = false) {
  try {
    const supabase = await createClient();
    if (!supabase) return { success: false, error: 'Supabase client not initialized' };

    const { data, error } = await supabase.rpc('check_out_seat', {
      p_seat_id: seatId,
      p_user_id: userId,
      p_is_admin: isAdmin,
    });

    if (error) return { success: false, error: error.message };
    return data;
  } catch (err: unknown) {
    const e = err as Error;
    return { success: false, error: e.message || 'Server checkout error' };
  }
}

export async function adminOverrideAction(seatId: string, newStatus: string, adminId: string) {
  try {
    const supabase = await createClient();
    if (!supabase) return { success: false, error: 'Supabase client not initialized' };

    const { data, error } = await supabase.rpc('admin_override_seat', {
      p_seat_id: seatId,
      p_new_status: newStatus,
      p_admin_id: adminId,
    });

    if (error) return { success: false, error: error.message };
    return data;
  } catch (err: unknown) {
    const e = err as Error;
    return { success: false, error: e.message || 'Server override error' };
  }
}

'use server';

import { createClient } from './supabase/server';
import { sendFeeReminderEmail, sendPaymentReceiptEmail } from './mailer';
import { DEFAULT_LIBRARY_SETTINGS } from './store/demo-store';

export async function markFeePaidAction(
  feeId: string,
  details: {
    paymentMode: 'cash' | 'upi' | 'card' | 'other';
    transactionRef: string;
    notes?: string;
  }
) {
  try {
    const supabase = await createClient();
    if (!supabase) return { success: false, error: 'Supabase client not initialized' };

    const receiptNumber = `RCPT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowIso = new Date().toISOString();

    const { data: updated, error } = await supabase
      .from('fee_records')
      .update({
        status: 'paid',
        payment_mode: details.paymentMode,
        transaction_ref: details.transactionRef,
        receipt_number: receiptNumber,
        notes: details.notes || null,
        paid_at: nowIso,
      })
      .eq('id', feeId)
      .select('*')
      .single();

    if (error) return { success: false, error: error.message };

    // Trigger official payment receipt email via Nodemailer
    if (updated?.user_email) {
      try {
        await sendPaymentReceiptEmail({
          toEmail: updated.user_email,
          studentName: updated.user_name,
          amount: updated.amount,
          paymentMode: details.paymentMode.toUpperCase(),
          transactionRef: details.transactionRef,
          receiptNumber,
          paidAt: new Date().toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }),
          monthYear: updated.month_year,
        });
      } catch (err) {
        console.error('Payment receipt email dispatch failed:', err);
      }
    }

    return { success: true, receiptNumber, data: updated };
  } catch (err: unknown) {
    const e = err as Error;
    return { success: false, error: e.message || 'Failed to update fee record' };
  }
}

export async function sendFeeReminderAction(feeId: string) {
  try {
    const supabase = await createClient();
    if (!supabase) return { success: false, error: 'Supabase client not initialized' };

    const { data: fee, error } = await supabase
      .from('fee_records')
      .select('*')
      .eq('id', feeId)
      .single();

    if (error || !fee) {
      return { success: false, error: error?.message || 'Fee record not found' };
    }

    // Send instant HTML email via Nodemailer
    const emailResult = await sendFeeReminderEmail({
      toEmail: fee.user_email,
      studentName: fee.user_name,
      dueAmount: fee.amount,
      dueDate: fee.due_date,
      monthYear: fee.month_year,
      upiId: process.env.NEXT_PUBLIC_LIBRARY_UPI_ID || DEFAULT_LIBRARY_SETTINGS.upi_id,
      upiName: process.env.NEXT_PUBLIC_LIBRARY_UPI_NAME || DEFAULT_LIBRARY_SETTINGS.upi_name,
    });

    // Record reminder timestamp
    await supabase
      .from('fee_records')
      .update({ last_reminder_sent_at: new Date().toISOString() })
      .eq('id', feeId);

    return { success: true, emailResult };
  } catch (err: unknown) {
    const e = err as Error;
    return { success: false, error: e.message || 'Fee reminder dispatch error' };
  }
}

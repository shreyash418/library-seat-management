import { NextRequest, NextResponse } from 'next/server';
import { sendCheckInEmail, sendFeeReminderEmail, sendPaymentReceiptEmail } from '@/lib/mailer';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, payload } = body;

    if (!type || !payload) {
      return NextResponse.json({ error: 'Missing type or payload' }, { status: 400 });
    }

    let result;
    if (type === 'check_in') {
      result = await sendCheckInEmail(payload);
    } else if (type === 'fee_reminder') {
      result = await sendFeeReminderEmail(payload);
    } else if (type === 'payment_receipt') {
      result = await sendPaymentReceiptEmail(payload);
    } else {
      return NextResponse.json({ error: 'Invalid email type' }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Email API handler error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

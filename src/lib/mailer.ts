import nodemailer, { type Transporter } from 'nodemailer';
import type { CheckInEmailPayload, FeeReminderEmailPayload, PaymentReceiptEmailPayload } from './types';

// Singleton transporter instance
let transporter: Transporter | null = null;

export function getTransporter() {
  if (transporter) return transporter;

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASS;

  if (!user || !pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass,
    },
  });

  return transporter;
}

/**
 * 1. Daily Check-in confirmation HTML email template
 */
export function getCheckInEmailHtml(payload: CheckInEmailPayload): string {
  const { studentName, seatNumber, checkInTime, zone } = payload;
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Seat Check-in Confirmed</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 40px 10px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
          <!-- Header -->
          <tr style="background: linear-gradient(135deg, #059669 0%, #10b981 100%);">
            <td style="padding: 30px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">QuietStudy Library</h1>
              <p style="margin: 6px 0 0; font-size: 14px; opacity: 0.9;">Seat Allocation & Attendance Confirmation</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding: 32px;">
              <p style="font-size: 16px; color: #374151; margin: 0 0 16px;">Hello <strong>${studentName}</strong>,</p>
              <p style="font-size: 15px; color: #4b5563; line-height: 1.5; margin: 0 0 24px;">
                You have successfully checked in to your study desk. Your seat is now locked for your session.
              </p>

              <!-- Seat Badge Card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px; text-align: center;">
                    <div style="font-size: 13px; text-transform: uppercase; color: #047857; font-weight: 600; letter-spacing: 0.5px;">Assigned Seat</div>
                    <div style="font-size: 32px; font-weight: 800; color: #065f46; margin: 4px 0;">${seatNumber}</div>
                    ${zone ? `<div style="font-size: 13px; color: #059669; font-weight: 500;">Zone: ${zone}</div>` : ''}
                    <div style="font-size: 14px; color: #10b981; margin-top: 6px;">Checked in at <strong>${checkInTime}</strong></div>
                  </td>
                </tr>
              </table>

              <!-- Rules Reminder -->
              <h3 style="font-size: 14px; text-transform: uppercase; color: #6b7280; margin: 0 0 10px; font-weight: 600;">Library Guidelines</h3>
              <ul style="font-size: 14px; color: #4b5563; line-height: 1.6; padding-left: 20px; margin: 0 0 24px;">
                <li>Maintain silence in study zones.</li>
                <li><strong>Taking a break?</strong> Scan your desk QR to trigger a 30-minute break lock.</li>
                <li><strong>Leaving?</strong> Scan your QR again to Check Out so other students can occupy the desk.</li>
              </ul>

              <div style="text-align: center; margin-top: 24px;">
                <p style="font-size: 13px; color: #9ca3af; margin: 0;">Have a productive study session!</p>
              </div>
            </td>
          </tr>
          <!-- Footer -->
          <tr style="background-color: #f9fafb; border-top: 1px solid #e5e7eb;">
            <td style="padding: 18px; text-align: center; font-size: 12px; color: #9ca3af;">
              © ${new Date().getFullYear()} QuietStudy Library Management System. 100% Free Tier Powered.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * 2. Fee Due Reminder HTML email template with UPI QR Code
 */
export function getFeeReminderEmailHtml(payload: FeeReminderEmailPayload): string {
  const { studentName, dueAmount, dueDate, monthYear, upiId, upiName } = payload;
  const upiPayLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=${dueAmount}&tn=${encodeURIComponent(`Library Fee ${monthYear} - ${studentName}`)}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiPayLink)}`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Library Fee Due Reminder</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 40px 10px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
          <!-- Header -->
          <tr style="background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%);">
            <td style="padding: 30px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 700;">QuietStudy Library</h1>
              <p style="margin: 6px 0 0; font-size: 14px; opacity: 0.9;">Monthly Fee Payment Reminder</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding: 32px;">
              <p style="font-size: 16px; color: #374151; margin: 0 0 16px;">Dear <strong>${studentName}</strong>,</p>
              <p style="font-size: 15px; color: #4b5563; line-height: 1.5; margin: 0 0 20px;">
                This is a friendly reminder that your library subscription fee for <strong>${monthYear}</strong> is due on or before <strong>${dueDate}</strong>.
              </p>

              <!-- Due Card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px; text-align: center;">
                    <div style="font-size: 13px; text-transform: uppercase; color: #b45309; font-weight: 600;">Amount Due</div>
                    <div style="font-size: 34px; font-weight: 800; color: #92400e; margin: 4px 0;">₹${dueAmount}</div>
                    <div style="font-size: 13px; color: #b45309;">Due Date: <strong>${dueDate}</strong></div>
                  </td>
                </tr>
              </table>

              <!-- QR Code Payment Section -->
              <div style="text-align: center; margin: 28px 0;">
                <p style="font-size: 14px; font-weight: 600; color: #374151; margin: 0 0 12px;">Scan to Pay directly via any UPI App (GPay, PhonePe, Paytm):</p>
                <div style="display: inline-block; padding: 12px; background: #ffffff; border: 2px solid #e5e7eb; border-radius: 8px;">
                  <img src="${qrImageUrl}" alt="Library UPI QR" width="180" height="180" style="display: block; margin: 0 auto;" />
                </div>
                <p style="margin: 12px 0 4px; font-size: 14px; color: #4b5563;">UPI ID: <strong style="color: #111827; background: #f3f4f6; padding: 3px 8px; border-radius: 4px;">${upiId}</strong></p>
                <p style="margin: 0; font-size: 12px; color: #6b7280;">Payee: ${upiName}</p>
                <div style="margin-top: 16px;">
                  <a href="${upiPayLink}" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 24px; border-radius: 6px; font-size: 14px; font-weight: 600;">Pay Via UPI App</a>
                </div>
              </div>

              <div style="background-color: #f9fafb; border-radius: 6px; padding: 14px; font-size: 13px; color: #6b7280; line-height: 1.5;">
                <strong>Note:</strong> After completing payment, please notify the library admin desk or provide the transaction ID for instant receipt generation.
              </div>
            </td>
          </tr>
          <!-- Footer -->
          <tr style="background-color: #f9fafb; border-top: 1px solid #e5e7eb;">
            <td style="padding: 18px; text-align: center; font-size: 12px; color: #9ca3af;">
              Questions? Reach out to library staff or reply to this email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * 3. Fee Payment Acknowledgment receipt HTML email template
 */
export function getPaymentReceiptEmailHtml(payload: PaymentReceiptEmailPayload): string {
  const { studentName, amount, paymentMode, transactionRef, receiptNumber, paidAt, monthYear } = payload;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Payment Receipt - QuietStudy Library</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 40px 10px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
          <!-- Header -->
          <tr style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);">
            <td style="padding: 30px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 700;">QuietStudy Library</h1>
              <p style="margin: 6px 0 0; font-size: 14px; opacity: 0.9;">Official Payment Receipt & Acknowledgment</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding: 32px;">
              <div style="text-align: center; margin-bottom: 24px;">
                <span style="display: inline-block; background-color: #d1fae5; color: #065f46; font-weight: 700; font-size: 13px; padding: 6px 14px; border-radius: 9999px;">
                  ✓ PAYMENT CONFIRMED
                </span>
                <p style="margin: 12px 0 0; font-size: 15px; color: #374151;">Thank you, <strong>${studentName}</strong>! Your payment has been recorded.</p>
              </div>

              <!-- Receipt Table -->
              <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; margin-bottom: 24px;">
                <tr style="background-color: #f9fafb; border-bottom: 1px solid #e5e7eb;">
                  <td style="padding: 12px 16px; font-size: 13px; color: #6b7280; font-weight: 600;">Receipt Number</td>
                  <td style="padding: 12px 16px; font-size: 13px; color: #111827; font-weight: 700; text-align: right;">${receiptNumber}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f3f4f6;">
                  <td style="padding: 12px 16px; font-size: 14px; color: #6b7280;">Billing Month</td>
                  <td style="padding: 12px 16px; font-size: 14px; color: #111827; font-weight: 600; text-align: right;">${monthYear}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f3f4f6;">
                  <td style="padding: 12px 16px; font-size: 14px; color: #6b7280;">Payment Date</td>
                  <td style="padding: 12px 16px; font-size: 14px; color: #111827; text-align: right;">${paidAt}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f3f4f6;">
                  <td style="padding: 12px 16px; font-size: 14px; color: #6b7280;">Payment Mode</td>
                  <td style="padding: 12px 16px; font-size: 14px; color: #111827; text-align: right; text-transform: uppercase; font-weight: 600;">${paymentMode}</td>
                </tr>
                <tr style="border-bottom: 1px solid #f3f4f6;">
                  <td style="padding: 12px 16px; font-size: 14px; color: #6b7280;">Transaction Ref</td>
                  <td style="padding: 12px 16px; font-size: 14px; color: #111827; text-align: right; font-family: monospace;">${transactionRef || 'N/A'}</td>
                </tr>
                <tr style="background-color: #eff6ff;">
                  <td style="padding: 14px 16px; font-size: 15px; color: #1e40af; font-weight: 700;">Total Paid</td>
                  <td style="padding: 14px 16px; font-size: 20px; color: #1e40af; font-weight: 800; text-align: right;">₹${amount}</td>
                </tr>
              </table>

              <p style="font-size: 13px; color: #6b7280; text-align: center; margin: 0;">
                This receipt is computer generated and valid for library access for the billing month.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr style="background-color: #f9fafb; border-top: 1px solid #e5e7eb;">
            <td style="padding: 18px; text-align: center; font-size: 12px; color: #9ca3af;">
              QuietStudy Library Management • All rights reserved
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Dispatch helper with live Gmail SMTP or graceful simulated mode
 */
export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ success: boolean; simulated?: boolean; messageId?: string; error?: string }> {
  try {
    const transporter = getTransporter();

    if (!transporter) {
      console.log(`[MAILER SIMULATION] To: ${to} | Subject: "${subject}" (GMAIL_USER or GMAIL_APP_PASS not configured)`);
      return {
        success: true,
        simulated: true,
        messageId: `simulated-${Date.now()}`,
      };
    }

    const fromAddress = process.env.GMAIL_FROM || `"QuietStudy Library" <${process.env.GMAIL_USER}>`;

    const info = await transporter.sendMail({
      from: fromAddress,
      to,
      subject,
      html,
    });

    return {
      success: true,
      simulated: false,
      messageId: info.messageId,
    };
  } catch (error: unknown) {
    const err = error as Error;
    console.error('[MAILER ERROR]', err);
    return {
      success: false,
      error: err.message || 'Failed to dispatch email via SMTP',
    };
  }
}

export async function sendCheckInEmail(payload: CheckInEmailPayload) {
  return sendEmail({
    to: payload.toEmail,
    subject: `Check-in Confirmed: Seat ${payload.seatNumber} at QuietStudy Library`,
    html: getCheckInEmailHtml(payload),
  });
}

export async function sendFeeReminderEmail(payload: FeeReminderEmailPayload) {
  return sendEmail({
    to: payload.toEmail,
    subject: `Fee Due Reminder: ₹${payload.dueAmount} for ${payload.monthYear}`,
    html: getFeeReminderEmailHtml(payload),
  });
}

export async function sendPaymentReceiptEmail(payload: PaymentReceiptEmailPayload) {
  return sendEmail({
    to: payload.toEmail,
    subject: `Payment Receipt ${payload.receiptNumber} - QuietStudy Library`,
    html: getPaymentReceiptEmailHtml(payload),
  });
}

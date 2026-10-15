# QuietStudy — 100% Free-Tier Library Seat & Student Management System

A production-ready, responsive, full-stack web application for modern libraries, study spaces, and co-working reading rooms. Built with **Next.js (App Router)**, **Tailwind CSS**, **shadcn/ui-inspired components**, **Supabase (PostgreSQL & Auth)**, and **Nodemailer (Gmail SMTP)**.

---

## 🌟 Architecture & Free-Tier Stack

| Component | Free-Tier Service | Cost | Capabilities |
| :--- | :--- | :--- | :--- |
| **Frontend & API** | **Next.js 16 (App Router)** on Vercel | **$0/mo** | Fast SSR, Server Actions, Partial Prerendering |
| **Database & Auth** | **Supabase (PostgreSQL + Auth)** | **$0/mo** | 500MB DB, 50,000 MAU, Realtime WebSocket pub/sub |
| **Concurrency Locking** | **PostgreSQL `FOR UPDATE` RPC** | **$0/mo** | Zero race condition atomic desk locking |
| **Email Engine** | **Nodemailer + Gmail SMTP** | **$0/mo** | 500 free emails/day via Google App Passwords |
| **Fee Collection** | **Offline UPI QR Direct** | **$0/mo** | Zero merchant fees, direct bank-to-bank transfer |

---

## 🎯 Core Features & Workflows

### 1. Physical QR Desk Flow (`/seat/[seatId]`)
- **Unique Cryptographic Desks**: Every desk has a unique physical sticker pointing to `/seat/[seatId]?token=[qr_token]`.
- **Atomic Concurrency Protection**: Multiple students scanning the same desk at the same split-second will never double-book. Supabase PostgreSQL uses row-level locking (`SELECT ... FOR UPDATE`) in `check_in_seat()`.
- **Occupied Protection**: If a desk is already occupied by someone else, displays a clear warning: *"Seat is already occupied. Please pick a vacant desk."*
- **Active Session Controls**:
  - **Step Out / Break**: Locks the desk for 30 minutes with a live countdown timer.
  - **Resume**: Restores active session and calculates break duration.
  - **Check Out**: Releases desk back to `vacant`, records check-out timestamp, and logs `total_minutes` to the student's study record.
- **Automated Check-in Email**: Dispatches an instant confirmation email with seat number, check-in time, and study guidelines.

### 2. Admin Portal (`/admin`)
- **Live Visual Seat Map**: Interactive floor plan with color codes:
  - 🟢 **Green**: Vacant (available for check-in)
  - 🔴 **Red**: Occupied (shows occupant name & start time)
  - 🟡 **Yellow**: On Break (30-minute reservation countdown)
  - ⚪ **Gray**: Maintenance / Out of service
- **Manual Overrides**: 1-click controls to force check-out any seat, put desks under maintenance, or reset to vacant.
- **Offline Fee Tracker**:
  - Filter and search fees by student, month, or payment status (*Paid*, *Pending*, *Overdue*).
  - **"Mark as Paid" Modal**: Select Payment Mode (Cash, UPI Direct, Card), enter transaction UTR reference, and optional notes.
  - **Automated Receipt Generation**: Generates an official receipt number (`RCPT-2026-XXXX`) and triggers an HTML receipt email.
  - **"Send Fee Reminder Email"**: Sends an HTML reminder with student name, due date, amount, and library UPI QR.
- **Enrolled Student Directory**: Searchable list with total study sessions, cumulative hours, and full attendance logs.
- **Printable QR Desk Stickers**: Generates high-resolution stickers ready to download, laminate, and stick on desks.

### 3. Student Self-Service (`/student`)
- **Live Library Occupancy Meter**: View real-time desk occupancy (e.g. *3 / 16 desks occupied - 81% vacant*) before leaving home.
- **Active Desk Banner**: Glowing shortcut banner if the student currently occupies a desk.
- **Personal Study Log**:
  - Total study hours accumulated this week/month.
  - Daily study streaks with flame badges 🔥.
  - Full attendance history table with check-in, check-out, and session durations.
- **Monthly Fee Status Card**:
  - Due date, monthly amount, and status badge.
  - Interactive UPI QR code for direct scanning via Google Pay, PhonePe, Paytm, or BHIM.
  - Direct *"Open UPI App"* link (`upi://pay?pa=...`).

### 4. Zero-Cost Nodemailer Email Engine (`src/lib/mailer.ts`)
Uses Gmail's free SMTP server (`smtp.gmail.com:465`) with 3 responsive HTML email templates:
1. **Daily Check-In Confirmation**: Confirms desk number, time, and quiet zone rules.
2. **Monthly Fee Due Reminder**: Contains due amount, due date, and library UPI QR image.
3. **Official Fee Payment Receipt**: Computer-generated receipt with transaction ID and payment mode.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Node.js 18+ (Tested on Node v22)
- Free Supabase account ([supabase.com](https://supabase.com))
- Gmail account for free SMTP notifications

### 2. Installation
```bash
git clone <repo-url>
cd library-seat-management
npm install
```

### 3. Environment Setup
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Configure your credentials in `.env.local`:
```ini
# Supabase PostgreSQL & Auth
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# Gmail Free SMTP (500 free emails/day)
# Generate a 16-char App Password at: https://myaccount.google.com/apppasswords
GMAIL_USER="yourlibrary@gmail.com"
GMAIL_APP_PASS="xxxx xxxx xxxx xxxx"
GMAIL_FROM='"QuietStudy Library" <yourlibrary@gmail.com>'

# Offline UPI Configuration
NEXT_PUBLIC_LIBRARY_UPI_ID="quietstudy@upi"
NEXT_PUBLIC_LIBRARY_UPI_NAME="QuietStudy Library Admin"
NEXT_PUBLIC_DEFAULT_MONTHLY_FEE="800"
```

> **Note**: Even without entering live Supabase or Gmail credentials, the app includes a reactive **Zero-Crash Hybrid Mode**. You can switch roles (Admin vs Students), test the physical QR flow, trigger break timers, and simulate email dispatches directly!

### 4. Supabase Database Migration
1. Go to your Supabase project dashboard -> **SQL Editor**.
2. Run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).
   *(This creates the tables, RLS policies, realtime publication, and the atomic `check_in_seat()`, `step_out_seat()`, and `check_out_seat()` stored procedures).*
3. Run [`supabase/seed.sql`](supabase/seed.sql) to populate 16 desks across 2 zones.

### 5. Supabase Google OAuth Setup (Optional for Social Login)
1. In Google Cloud Console, create an OAuth 2.0 Client ID.
2. Add Authorized Redirect URI: `https://<your-project>.supabase.co/auth/v1/callback`.
3. In Supabase Dashboard -> **Authentication** -> **Providers** -> **Google**:
   - Enable Google.
   - Enter your Client ID and Client Secret.

### 6. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📁 Project Directory Structure

```text
library-seat-management/
├── src/
│   ├── app/
│   │   ├── layout.tsx                # Root layout with reactive Navbar & Suspense
│   │   ├── page.tsx                  # Home page & real-time visual seat map
│   │   ├── admin/page.tsx            # Admin portal (Map, Fee Tracker, Students, Stickers)
│   │   ├── student/page.tsx          # Student self-service (Occupancy, Log, Fee UPI QR)
│   │   ├── seat/[seatId]/page.tsx    # Physical QR desk flow with atomic allocation & break controls
│   │   ├── auth/
│   │   │   ├── login/page.tsx        # Google OAuth & Magic Link login page
│   │   │   └── callback/route.ts     # Supabase auth code exchange handler
│   │   └── api/
│   │       └── email/send/route.ts   # Nodemailer email dispatcher endpoint
│   ├── components/
│   │   ├── navbar.tsx                # Sticky navbar with role/user switcher & active seat banner
│   │   ├── qr-code-display.tsx       # QR code generator & downloadable desk sticker component
│   │   ├── qr-scanner-modal.tsx      # Interactive physical QR scan simulator
│   │   └── ui/                       # Reusable UI components (Button, Card, Badge, Modal, Input, Alert)
│   ├── lib/
│   │   ├── mailer.ts                 # Nodemailer Gmail transport & HTML templates (Check-in, Reminder, Receipt)
│   │   ├── types.ts                  # Core TypeScript types for Seats, Profiles, Fees, Attendance
│   │   ├── seat-actions.ts           # Next.js Server Actions for atomic seat allocation
│   │   ├── fee-actions.ts            # Next.js Server Actions for offline fee tracking & receipts
│   │   ├── store/demo-store.ts       # Reactive local & demo data store with state subscriptions
│   │   └── supabase/
│   │       ├── client.ts             # Browser Supabase client
│   │       └── server.ts             # Server Supabase client (cookies)
│   └── middleware.ts                 # Next.js route protection & session refresh
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql    # Complete SQL migration with FOR UPDATE atomic functions
│   └── seed.sql                      # Seed desks across 2 zones
├── .env.example                      # Environment variables documentation template
├── package.json
└── README.md
```

---

## 🔒 Atomic Concurrency Deep-Dive

When multiple students rush into the library and attempt to scan the same vacant desk at the exact same millisecond:

```sql
select * into v_seat
from public.seats
where id = p_seat_id
for update; -- <-- Row lock prevents race conditions
```

1. **Transaction A** obtains an exclusive lock on the row for `Desk 03`.
2. **Transaction B** waits until Transaction A commits.
3. Transaction A sets `status = 'occupied'`, assigns `current_user_id`, opens the `attendance_sessions` record, and commits.
4. Transaction B acquires the lock, sees `status = 'occupied'`, and immediately returns:
   ```json
   { "success": false, "error": "Seat is already occupied. Please pick a vacant desk." }
   ```
5. Race condition is 100% prevented at the database kernel level without needing Redis or extra paid services.

---

## 📄 License
MIT License. Free to use, deploy, and customize for schools, libraries, colleges, and shared study rooms!

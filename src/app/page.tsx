'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  QrCode,
  Shield,
  User,
  Coffee,
  CheckCircle,
  AlertCircle,
  Clock,
  Sparkles,
  ArrowRight,
  Zap,
  Building,
  CreditCard,
  Mail,
  Lock,
} from 'lucide-react';
import { getDemoStore, subscribeToStore } from '@/lib/store/demo-store';
import { Seat, Profile } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QRScannerModal } from '@/components/qr-scanner-modal';

export default function HomePage() {
  const router = useRouter();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  useEffect(() => {
    const store = getDemoStore();
    const sync = async () => {
      const supabase = createClient();
      if (supabase) {
        try {
          const { data: dbSeats } = await supabase.from('seats').select('*').order('seat_number');
          if (dbSeats && dbSeats.length > 0) {
            setSeats(dbSeats);
            setCurrentUser(store.getCurrentUser());
            return;
          }
        } catch (err) {
          console.warn('Supabase query failed on home page:', err);
        }
      }
      const data = store.getData();
      setSeats(data.seats);
      setCurrentUser(store.getCurrentUser());
    };

    sync();
    const unsub = subscribeToStore(sync);
    return () => unsub();
  }, []);

  const totalSeats = seats.length;
  const vacantSeats = seats.filter((s) => s.status === 'vacant');
  const occupiedSeats = seats.filter((s) => s.status === 'occupied');
  const breakSeats = seats.filter((s) => s.status === 'break');
  const maintenanceSeats = seats.filter((s) => s.status === 'maintenance');
  const occupancyPercent = totalSeats > 0 ? Math.round(((occupiedSeats.length + breakSeats.length) / totalSeats) * 100) : 0;

  const filteredSeats =
    selectedZone === 'all'
      ? seats
      : seats.filter((s) => s.zone.toLowerCase().includes(selectedZone.toLowerCase()));

  const handleSeatClick = (seat: Seat) => {
    // Navigate directly to the physical QR desk URL with token
    router.push(`/seat/${seat.id}?token=${seat.qr_token}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50 pb-20">
      {/* HERO SECTION */}
      <div className="border-b border-gray-200 bg-white/60 backdrop-blur-xs py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 animate-in fade-in">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            Live Library Desk Status • 100% Free-Tier Architecture
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-gray-900 tracking-tight max-w-3xl mx-auto leading-tight">
            Smart Library Seat &amp; Student Management
          </h1>

          <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Physical QR check-in with atomic desk locks, 30-minute break reservations, offline UPI fee tracking, and automated Nodemailer updates.
          </p>

          {/* Quick CTA Actions */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              variant="primary"
              size="lg"
              onClick={() => setIsScannerOpen(true)}
              className="gap-2 font-bold shadow-lg shadow-emerald-600/25 cursor-pointer"
            >
              <QrCode className="w-5 h-5" />
              Scan Desk QR Code
            </Button>

            <Link href="/student">
              <Button variant="outline" size="lg" className="gap-2 font-semibold">
                <User className="w-5 h-5 text-emerald-600" />
                {currentUser ? 'My Dashboard' : 'Student Portal'}
              </Button>
            </Link>

            {currentUser?.role === 'admin' && (
              <Link href="/admin">
                <Button variant="secondary" size="lg" className="gap-2 font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100">
                  <Shield className="w-5 h-5 text-blue-600" />
                  Admin Portal
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* LIVE OCCUPANCY BANNER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-md p-4 sm:p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
          <div className="text-center p-2">
            <div className="text-xs uppercase font-bold text-gray-400">Total Desks</div>
            <div className="text-3xl font-extrabold text-gray-900 mt-1">{totalSeats}</div>
            <div className="text-[11px] text-gray-500">2 Study Zones</div>
          </div>
          <div className="text-center p-2">
            <div className="text-xs uppercase font-bold text-emerald-600 flex items-center justify-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Vacant
            </div>
            <div className="text-3xl font-extrabold text-emerald-700 mt-1">{vacantSeats.length}</div>
            <div className="text-[11px] text-emerald-600 font-medium">Ready to scan &amp; occupy</div>
          </div>
          <div className="text-center p-2">
            <div className="text-xs uppercase font-bold text-rose-600 flex items-center justify-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> Occupied
            </div>
            <div className="text-3xl font-extrabold text-rose-700 mt-1">{occupiedSeats.length}</div>
            <div className="text-[11px] text-gray-500">Studying actively</div>
          </div>
          <div className="text-center p-2">
            <div className="text-xs uppercase font-bold text-amber-600 flex items-center justify-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> On Break
            </div>
            <div className="text-3xl font-extrabold text-amber-700 mt-1">{breakSeats.length}</div>
            <div className="text-[11px] text-gray-500">30 min break lock</div>
          </div>
        </div>
      </div>

      {/* LIVE VISUAL SEAT MAP GRID */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-gray-900">
              Interactive Library Seat Map
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Click any desk to simulate scanning its physical QR code and check in.
            </p>
          </div>

          {/* Zone Filter */}
          <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setSelectedZone('all')}
              className={`px-3 py-1.5 rounded-lg transition ${
                selectedZone === 'all'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All Zones ({seats.length})
            </button>
            <button
              onClick={() => setSelectedZone('Silent')}
              className={`px-3 py-1.5 rounded-lg transition ${
                selectedZone === 'Silent'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Floor 1: Silent Zone
            </button>
            <button
              onClick={() => setSelectedZone('Discussion')}
              className={`px-3 py-1.5 rounded-lg transition ${
                selectedZone === 'Discussion'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Floor 2: Discussion
            </button>
          </div>
        </div>

        {/* The Desk Grid */}
        {filteredSeats.length === 0 ? (
          <div className="py-16 text-center border-2 border-dashed border-gray-200 rounded-3xl bg-white p-8">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900">No Desks Available</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">
              There are currently no desks configured in this zone. As an admin, you can add new desks and print QR stickers in the Admin Portal.
            </p>
            {currentUser?.role === 'admin' ? (
              <div className="mt-4">
                <Link href="/admin">
                  <Button variant="primary" size="sm" className="gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    Go to Admin Portal
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-xs text-gray-400">Please check back shortly or check another library zone.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3 sm:gap-4">
            {filteredSeats.map((seat) => {
              const isVacant = seat.status === 'vacant';
              const isOccupied = seat.status === 'occupied';
              const isBreak = seat.status === 'break';
              const isMaint = seat.status === 'maintenance';

              return (
                <button
                  key={seat.id}
                  type="button"
                  onClick={() => handleSeatClick(seat)}
                  className={`p-3.5 rounded-2xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[125px] relative group hover:shadow-lg hover:-translate-y-0.5 ${
                    isVacant
                      ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 hover:bg-emerald-100/90'
                      : isOccupied
                      ? 'bg-rose-50 border-rose-300 text-rose-950 hover:bg-rose-100/90'
                      : isBreak
                      ? 'bg-amber-50 border-amber-300 text-amber-950 hover:bg-amber-100/90'
                      : 'bg-slate-100 border-slate-300 text-slate-800 opacity-60'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-extrabold text-base tracking-tight">{seat.seat_number}</span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          isVacant
                            ? 'bg-emerald-500 ring-2 ring-emerald-300'
                            : isOccupied
                            ? 'bg-rose-500 ring-2 ring-rose-300'
                            : isBreak
                            ? 'bg-amber-500 ring-2 ring-amber-300 animate-pulse'
                            : 'bg-gray-400'
                        }`}
                      />
                    </div>
                    <span className="text-[10px] text-gray-500 block truncate">{seat.zone.split('(')[0]}</span>
                  </div>

                  <div className="mt-3 pt-2 border-t border-black/5 text-[11px]">
                    {isVacant && (
                      <div className="text-emerald-700 font-bold flex items-center justify-between">
                        <span>VACANT</span>
                        <QrCode className="w-3.5 h-3.5 text-emerald-600 opacity-70 group-hover:opacity-100" />
                      </div>
                    )}
                    {isOccupied && (
                      <div className="text-rose-900 font-semibold truncate">
                        👤 {seat.current_user_name || 'Occupied'}
                      </div>
                    )}
                    {isBreak && (
                      <div className="text-amber-900 font-semibold flex items-center gap-1">
                        <Coffee className="w-3.5 h-3.5" />
                        Break (30m)
                      </div>
                    )}
                    {isMaint && (
                      <div className="text-slate-500 font-medium">
                        Maintenance
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* CORE WORKFLOWS EXPLANATION */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <h3 className="text-xl font-bold text-gray-900 text-center mb-8">
          Production Architecture &amp; Workflows
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="shadow-xs hover:shadow-md transition">
            <CardHeader>
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-2">
                <QrCode className="w-5 h-5" />
              </div>
              <CardTitle className="text-base font-bold">1. Physical QR Desk Flow</CardTitle>
              <CardDescription className="text-xs">
                Students scan the unique QR sticker at their desk. If vacant, atomic Postgres <code className="font-mono bg-gray-100 px-1 py-0.5 rounded">FOR UPDATE</code> locks the seat instantly.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="shadow-xs hover:shadow-md transition">
            <CardHeader>
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-2">
                <Coffee className="w-5 h-5" />
              </div>
              <CardTitle className="text-base font-bold">2. 30-Min Step Out &amp; Breaks</CardTitle>
              <CardDescription className="text-xs">
                Students stepping out tap &quot;Step Out / Break&quot; to reserve their desk for 30 minutes, preventing seat poaching during meals or prayer.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="shadow-xs hover:shadow-md transition">
            <CardHeader>
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-2">
                <Mail className="w-5 h-5" />
              </div>
              <CardTitle className="text-base font-bold">3. Free Email Engine &amp; UPI</CardTitle>
              <CardDescription className="text-xs">
                Zero-cost Nodemailer Gmail SMTP sends daily check-in logs, monthly UPI QR fee reminders, and verified payment receipts.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>

      <QRScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
    </div>
  );
}

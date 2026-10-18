'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from './ui/modal';
import { Button } from './ui/button';
import { QrCode, ArrowRight, Sparkles } from 'lucide-react';
import { getDemoStore } from '@/lib/store/demo-store';
import { createClient } from '@/lib/supabase/client';
import { Seat } from '@/lib/types';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QRScannerModal({ isOpen, onClose }: QRScannerModalProps) {
  const router = useRouter();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeatId, setSelectedSeatId] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;

    const loadSeats = async () => {
      const supabase = createClient();
      if (supabase) {
        try {
          const { data } = await supabase.from('seats').select('*').order('seat_number');
          if (data && data.length > 0) {
            setSeats(data);
            setSelectedSeatId(data[0].id);
            return;
          }
        } catch (err) {
          console.warn('Failed to fetch seats for scanner:', err);
        }
      }

      const localSeats = getDemoStore().getData().seats;
      setSeats(localSeats);
      if (localSeats.length > 0) {
        setSelectedSeatId(localSeats[0].id);
      }
    };

    loadSeats();
  }, [isOpen]);

  const handleSimulateScan = (seatId: string) => {
    const seat = seats.find((s) => s.id === seatId);
    if (!seat) return;
    onClose();
    router.push(`/seat/${seat.id}?token=${seat.qr_token}`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Scan Desk QR Code"
      description="In the physical library, students scan the physical QR sticker attached to their desk."
    >
      <div className="space-y-4">
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3">
          <QrCode className="h-8 w-8 text-emerald-600 shrink-0" />
          <div className="text-xs text-emerald-900 leading-relaxed">
            <span className="font-semibold block text-sm mb-0.5">Physical QR Simulation</span>
            Select any desk below to simulate aiming your phone camera at that desk&apos;s physical QR sticker.
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-700 block">Select Desk to Scan:</label>
          {seats.length === 0 ? (
            <div className="p-6 text-center border rounded-xl bg-gray-50 text-xs text-gray-500">
              No desks configured yet. Please add study desks in the Admin Portal.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto p-1">
              {seats.map((seat) => (
                <button
                  key={seat.id}
                  type="button"
                  onClick={() => setSelectedSeatId(seat.id)}
                  className={`p-2.5 rounded-lg border text-left text-xs transition flex flex-col justify-between cursor-pointer ${
                    selectedSeatId === seat.id
                      ? 'border-emerald-600 bg-emerald-50/70 font-semibold text-emerald-950 ring-2 ring-emerald-500/30'
                      : 'border-gray-200 hover:border-gray-300 bg-white text-gray-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{seat.seat_number}</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        seat.status === 'occupied'
                          ? 'bg-rose-500'
                          : seat.status === 'break'
                          ? 'bg-amber-500'
                          : seat.status === 'maintenance'
                          ? 'bg-gray-400'
                          : 'bg-emerald-500'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] text-gray-500 truncate mt-1">{seat.zone.split('(')[0]}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2 flex justify-end gap-2 border-t border-gray-100">
          <Button variant="ghost" onClick={onClose} size="sm">
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleSimulateScan(selectedSeatId)}
            disabled={!selectedSeatId || seats.length === 0}
            className="gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Scan Desk & Allocate
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </Modal>
  );
}


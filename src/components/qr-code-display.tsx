'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Copy, Check, ExternalLink } from 'lucide-react';

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  label?: string;
  subLabel?: string;
  downloadFilename?: string;
  showActions?: boolean;
}

export function QRCodeDisplay({
  value,
  size = 200,
  label,
  subLabel,
  downloadFilename = 'qr-code.png',
  showActions = true,
}: QRCodeDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dataUrl, setDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!value) return;

    QRCode.toDataURL(value, {
      width: size * 2, // 2x for high DPI printing
      margin: 2,
      color: {
        dark: '#111827',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'H',
    })
      .then((url) => {
        setDataUrl(url);
      })
      .catch((err) => {
        console.error('QR code generation failed:', err);
      });
  }, [value, size]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = downloadFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-gray-200 shadow-sm text-center">
      {label && <h4 className="font-bold text-gray-900 text-lg mb-1">{label}</h4>}
      {subLabel && <p className="text-xs text-gray-500 mb-3">{subLabel}</p>}

      <div className="p-3 bg-white rounded-lg border border-gray-100 shadow-inner inline-block">
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={label || 'QR Code'}
            width={size}
            height={size}
            className="rounded object-contain mx-auto"
          />
        ) : (
          <div
            style={{ width: size, height: size }}
            className="flex items-center justify-center bg-gray-50 text-gray-400 text-xs animate-pulse rounded"
          >
            Generating QR...
          </div>
        )}
      </div>

      {showActions && (
        <div className="flex items-center gap-2 mt-4">
          <button
            onClick={handleDownload}
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            title="Download PNG sticker for printing"
          >
            <Download className="w-3.5 h-3.5" />
            Download Sticker
          </button>
          <button
            onClick={handleCopy}
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            title="Copy URL"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
        </div>
      )}
    </div>
  );
}

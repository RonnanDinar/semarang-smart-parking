import { useEffect, useMemo, useState } from 'react';
import * as QRCode from 'qrcode';

interface CodeProps {
  value: string;
  className?: string;
  label?: string;
}

export function LocalQrCode({
  value,
  className = '',
  label = 'QR Code',
}: CodeProps) {
  const [qrImage, setQrImage] = useState('');

  useEffect(() => {
    let isMounted = true;

    QRCode.toDataURL(value || 'PARKSMART', {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 300,
      color: {
        dark: '#111827',
        light: '#FFFFFF',
      },
    })
      .then((url: string) => {
        if (isMounted) setQrImage(url);
      })
      .catch(() => {
        if (isMounted) setQrImage('');
      });

    return () => {
      isMounted = false;
    };
  }, [value]);

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      {qrImage ? (
        <img src={qrImage} alt={label} className="w-full h-full object-contain" />
      ) : (
        <div className="w-full h-full min-w-40 min-h-40 flex items-center justify-center bg-white text-xs text-red-500 rounded-xl">
          QR gagal dibuat
        </div>
      )}
    </div>
  );
}

export function LocalBarcode({
  value,
  className = '',
  label = 'Barcode',
}: CodeProps) {
  const bars = useMemo(() => {
    const text = value || 'PARKSMART';
    return text.split('').map((char, index) => {
      const width = (char.charCodeAt(0) % 4) + 1;
      const height = 70 + ((char.charCodeAt(0) + index) % 25);
      return { width, height };
    });
  }, [value]);

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div
        aria-label={label}
        className="bg-white p-4 rounded-xl flex items-end gap-[2px] border border-gray-200"
      >
        {bars.map((bar, index) => (
          <div
            key={index}
            className="bg-gray-900"
            style={{ width: `${bar.width}px`, height: `${bar.height}px` }}
          />
        ))}
      </div>

      <p className="text-[10px] text-gray-500 mt-2 font-mono break-all text-center">
        {value}
      </p>
    </div>
  );
}

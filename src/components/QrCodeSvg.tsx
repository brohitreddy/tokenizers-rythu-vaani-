import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
}

export function QrCodeSvg({
  value,
  size = 34,
  label = 'Scannable RSK Counter Pass QR code',
}: QrCodeSvgProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      margin: 1,
      width: Math.max(176, size * 2),
      errorCorrectionLevel: 'M',
      color: {
        dark: '#11161A',
        light: '#F8F7F2',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="bg-card-ivory flex items-center justify-center text-[9px] text-card-ink font-label"
        aria-label={label}
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={label}
      className="block bg-card-ivory"
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
    />
  );
}

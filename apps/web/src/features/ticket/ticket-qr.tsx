import { QRCodeSVG } from 'qrcode.react';

interface TicketQrProps {
  token: string;
  size: number;
  label: string;
}

/** Drawn offline from the ticket's `qrToken`; this module loads lazily with the ticket. */
export default function TicketQr({ token, size, label }: TicketQrProps) {
  return (
    <div className="rounded-[18px] bg-white p-4 leading-none">
      <QRCodeSVG value={token} size={size} level="M" title={label} role="img" aria-label={label} />
    </div>
  );
}

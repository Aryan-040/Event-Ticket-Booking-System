import QRCode from 'qrcode';
import type { BookingWithEvent } from '@/types';

/**
 * Generates a unique QR code payload for a booking.
 * Encodes booking ID, event code, ticket count and timestamp so the QR
 * is both human-readable and verifiable.
 */
function buildQRPayload(booking: BookingWithEvent): string {
  return JSON.stringify({
    bookingId: booking.id,
    eventCode: booking.event.eventCode,
    tickets: booking.tickets,
    issuedAt: new Date().toISOString(),
  });
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

const CATEGORY_COLORS: Record<string, string> = {
  concert: '#7c3aed',
  conference: '#1d4ed8',
  sports: '#15803d',
  theatre: '#b45309',
};

/**
 * Draws a rounded rectangle on canvas.
 */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Wraps text to a max pixel width, returns array of lines.
 */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Renders the ticket onto a canvas and returns it.
 */
async function renderTicket(booking: BookingWithEvent): Promise<HTMLCanvasElement> {
  const W = 800;
  const H = 420;
  const accentColor = CATEGORY_COLORS[booking.event.category] ?? '#374151';

  const canvas = document.createElement('canvas');
  canvas.width = W * 2;   // 2× for retina
  canvas.height = H * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  // ── Background ──────────────────────────────────────────────────────────
  roundRect(ctx, 0, 0, W, H, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // ── Left colour strip ────────────────────────────────────────────────────
  roundRect(ctx, 0, 0, 12, H, 0);
  ctx.fillStyle = accentColor;
  ctx.fill();

  // ── Header band ──────────────────────────────────────────────────────────
  ctx.fillStyle = accentColor;
  ctx.fillRect(12, 0, W - 12, 72);

  // Header: "EVENT TICKET" label
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.letterSpacing = '2px';
  ctx.fillText('EVENT TICKET', 32, 24);
  ctx.letterSpacing = '0px';

  // Header: event name
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const nameLines = wrapText(ctx, booking.event.name, W - 230);
  nameLines.slice(0, 2).forEach((line, i) => ctx.fillText(line, 32, 48 + i * 24));

  // Category pill in header
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, W - 150, 18, 120, 28, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(booking.event.category.toUpperCase(), W - 90, 36);
  ctx.textAlign = 'left';

  // ── Perforation line ──────────────────────────────────────────────────────
  const perfX = W - 200;
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(perfX, 72);
  ctx.lineTo(perfX, H);
  ctx.stroke();
  ctx.setLineDash([]);

  // Semicircle notches on perforation
  for (const y of [72, H]) {
    ctx.beginPath();
    ctx.arc(perfX, y, 10, y === 72 ? Math.PI : 0, y === 72 ? 0 : Math.PI);
    ctx.fillStyle = '#f3f4f6';
    ctx.fill();
  }

  // ── Left body — event details ─────────────────────────────────────────────
  const col = 32;
  let y = 102;
  const lineH = 28;

  const detail = (icon: string, label: string, value: string) => {
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#6b7280';
    ctx.fillText(label.toUpperCase(), col, y);
    y += 14;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = '#111827';
    ctx.fillText(`${icon}  ${value}`, col, y);
    y += lineH;
  };

  detail('📍', 'Venue', booking.event.venue);
  detail('📅', 'Date', formatDate(booking.event.dateTime));
  detail('🕐', 'Time', formatTime(booking.event.dateTime));
  detail('🎟', 'Tickets', `${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''}`);
  detail('💰', 'Total Paid', formatCurrency(booking.totalPrice));

  // Booking ID (small, grey)
  ctx.font = '10px monospace';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText(`Booking ID: ${booking.id}`, col, H - 20);

  // ── Right stub — QR code ──────────────────────────────────────────────────
  const stubX = perfX + 16;
  const qrSize = 130;
  const qrX = stubX + (200 - 32 - qrSize) / 2;
  const qrY = 90;

  const qrDataUrl = await QRCode.toDataURL(buildQRPayload(booking), {
    width: qrSize * 2,
    margin: 1,
    color: { dark: '#111827', light: '#ffffff' },
  });

  await new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
      resolve();
    };
    img.src = qrDataUrl;
  });

  // QR label
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillStyle = '#6b7280';
  ctx.textAlign = 'center';
  ctx.fillText('Scan to verify', qrX + qrSize / 2, qrY + qrSize + 14);

  // Status badge below QR
  const statusConfirmed = booking.status === 'confirmed';
  ctx.fillStyle = statusConfirmed ? '#dcfce7' : '#f3f4f6';
  roundRect(ctx, qrX, qrY + qrSize + 24, qrSize, 24, 12);
  ctx.fill();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = statusConfirmed ? '#15803d' : '#6b7280';
  ctx.fillText(statusConfirmed ? '✓ CONFIRMED' : '✗ CANCELLED', qrX + qrSize / 2, qrY + qrSize + 40);
  ctx.textAlign = 'left';

  // ── Bottom strip ──────────────────────────────────────────────────────────
  ctx.fillStyle = '#f9fafb';
  ctx.fillRect(12, H - 36, W - 12, 36);
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText(
    `Issued: ${new Date().toLocaleString('en-IN')}  •  Event Ticket Booking System`,
    32,
    H - 14
  );

  // ── Outer border ─────────────────────────────────────────────────────────
  roundRect(ctx, 0, 0, W, H, 16);
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 1;
  ctx.stroke();

  return canvas;
}

/**
 * Generates and downloads a ticket PNG for the given booking.
 */
export async function downloadTicket(booking: BookingWithEvent): Promise<void> {
  const canvas = await renderTicket(booking);
  const link = document.createElement('a');
  link.download = `ticket-${booking.event.eventCode}-${booking.id.slice(0, 8)}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

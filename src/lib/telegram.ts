import type { OrderRecord } from '../types';

const TELEGRAM_BOT_TOKEN =
  import.meta.env.VITE_TELEGRAM_BOT_TOKEN ||
  '9100863217:AAFitb0DRzThjKOUN7skUwa4FkXi3SqakVM';

const TELEGRAM_ADMIN_CHAT_ID =
  import.meta.env.VITE_TELEGRAM_CHAT_ID || '9168972215';

export async function sendOrderTelegramNotification(
  order: OrderRecord
): Promise<boolean> {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_ADMIN_CHAT_ID) return false;

  const paymentLabel = (order.paymentMethod || 'CASH').toUpperCase();

  const lines = [
    '🛵 *ORDER BARU MARIDE*',
    `ID: \`${order.orderId}\``,
    `Layanan: ${order.serviceName}`,
    `Pelanggan: ${order.customerName} (${order.phone})`,
    `Jemput: ${order.pickupAddress}`,
    order.destination && order.destination !== '-'
      ? `Tujuan: ${order.destination}`
      : null,
    `Waktu: ${order.pickupTime}`,
    `Estimasi: ${order.estimatedPrice}`,
    `Bayar: ${paymentLabel}`,
    order.notes ? `Catatan: ${order.notes}` : null,
  ].filter(Boolean);

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_ADMIN_CHAT_ID,
          text: lines.join('\n'),
          parse_mode: 'Markdown',
        }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
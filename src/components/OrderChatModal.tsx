import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { MessageCircle, Send, Shield, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { playChime, sendBrowserNotification } from '../lib/sfx';
import type { OrderChatRole, OrderMessageRecord, OrderRecord } from '../types';

interface OrderChatModalProps {
  open: boolean;
  order: OrderRecord | null;
  user: User | null;
  isAdmin: boolean;
  isDriver: boolean;
  driverDisplayName?: string;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const QUICK_REPLIES: Record<OrderChatRole, string[]> = {
  buyer: [
    'Saya sudah di titik jemput.',
    'Boleh tunggu 2 menit ya?',
    'Paket/barang sudah siap.',
  ],
  driver: [
    'Saya sudah sampai titik jemput.',
    'Sedang dalam perjalanan.',
    'Mohon konfirmasi patokan lokasi.',
  ],
  admin: [
    'Admin memantau pesanan ini.',
    'Silakan koordinasi di room ini ya.',
  ],
};

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrderChatModal({
  open,
  order,
  user,
  isAdmin,
  isDriver,
  driverDisplayName,
  onClose,
  onToast,
}: OrderChatModalProps) {
  const [messages, setMessages] = useState<OrderMessageRecord[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const initializedRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());

  const senderRole: OrderChatRole = isAdmin
    ? 'admin'
    : isDriver && order && order.driverUid === user?.uid
    ? 'driver'
    : 'buyer';

  useEffect(() => {
    if (!open || !order || order.source === 'local') {
      setMessages([]);
      setChatError(null);
      initializedRef.current = false;
      seenIdsRef.current.clear();
      return;
    }

    setLoading(true);
    setChatError(null);
    initializedRef.current = false;
    seenIdsRef.current.clear();

    const messagesRef = collection(db, 'orders', order.orderId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'), limit(100));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: OrderMessageRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt;
          return {
            id: d.id,
            orderId: order.orderId,
            senderUid: String(data.senderUid || ''),
            senderRole: (data.senderRole as OrderChatRole) || 'buyer',
            senderName: String(data.senderName || 'Pengguna'),
            text: String(data.text || ''),
            createdAtMs: created instanceof Timestamp ? created.toMillis() : Date.now(),
          };
        });

        if (!initializedRef.current) {
          initializedRef.current = true;
          seenIdsRef.current = new Set(next.map((m) => m.id));
        } else {
          const incomingNew = next.filter(
            (m) => !seenIdsRef.current.has(m.id) && m.senderUid !== user?.uid
          );
          if (incomingNew.length > 0) {
            const latest = incomingNew[incomingNew.length - 1];
            playChime('diambil');
            sendBrowserNotification(
              `Chat Order ${order.orderId}`,
              `${latest.senderName}: ${latest.text}`
            );
            onToast(`Pesan baru dari ${latest.senderName}`);
          }
          seenIdsRef.current = new Set(next.map((m) => m.id));
        }

        setMessages(next);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setChatError('Gagal memuat room chat. Periksa izin Firestore Rules.');
        handleFirestoreError(err, OperationType.LIST, `orders/${order.orderId}/messages`);
      }
    );

    return unsub;
  }, [open, order, user?.uid, onToast]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, open]);

  if (!open || !order) return null;

  const canChat = Boolean(user && order.source !== 'local');

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canChat || !user || sending) return;

    const cleanText = draft.trim().slice(0, 500);
    if (!cleanText) return;

    const senderName =
      senderRole === 'admin'
        ? 'Admin MaRide'
        : senderRole === 'driver'
        ? (driverDisplayName || user.displayName || 'Driver MaRide').slice(0, 60)
        : (order.customerName || 'Pelanggan').slice(0, 60);

    setSending(true);
    setChatError(null);
    try {
      await addDoc(collection(db, 'orders', order.orderId, 'messages'), {
        orderId: order.orderId,
        senderUid: user.uid,
        senderRole,
        senderName,
        text: cleanText,
        createdAt: serverTimestamp(),
      });
      setDraft('');
    } catch (err) {
      setChatError('Pesan gagal terkirim. Periksa izin room chat.');
      onToast('Gagal mengirim pesan. Periksa izin room chat.');
      handleFirestoreError(err, OperationType.CREATE, `orders/${order.orderId}/messages`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Room chat order ${order.orderId}`}
    >
      <div className="w-full sm:max-w-lg h-[82dvh] sm:h-[600px] bg-white dark:bg-[#0f172a] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <header className="px-4 py-3.5 bg-[#013880] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-bold truncate">
              <MessageCircle className="w-4 h-4 text-[#EAA32A] shrink-0" />
              <span className="truncate">Room Chat · {order.orderId}</span>
            </div>
            <p className="text-[11px] text-blue-100/90 truncate">
              {order.serviceName} · Driver: {order.driverName || 'Menunggu'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Tutup room chat"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Privacy Notice */}
        <div className="px-4 py-2 bg-blue-50/90 dark:bg-blue-950/30 border-b border-blue-200/70 dark:border-blue-900/60 text-[11px] text-slate-700 dark:text-slate-300 flex items-center gap-2 shrink-0">
          <Shield className="w-3.5 h-3.5 text-[#013880] dark:text-[#EAA32A] shrink-0" />
          <span>Nomor WA disembunyikan demi privasi. Koordinasi jemput/antar cukup di room ini.</span>
        </div>

        {/* Inline Error Banner */}
        {chatError && (
          <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/50 border-b border-rose-200 dark:border-rose-800/70 text-[11px] font-semibold text-rose-700 dark:text-rose-300 shrink-0">
            {chatError}
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5 bg-[#f2f5fa] dark:bg-[#0b101b]">
          {order.source === 'local' ? (
            <div className="text-center text-xs text-slate-500 dark:text-slate-400 py-10">
              Room chat hanya tersedia untuk pesanan yang tersimpan di server.
            </div>
          ) : loading ? (
            <div className="text-center text-xs text-slate-500 dark:text-slate-400 py-10">
              Memuat percakapan...
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center text-xs text-slate-500 dark:text-slate-400 py-10">
              Belum ada pesan. Mulai koordinasi titik jemput atau catatan di sini.
            </div>
          ) : (
            messages.map((msg) => {
              const mine = user ? msg.senderUid === user.uid : false;
              const roleBadge =
                msg.senderRole === 'admin'
                  ? 'Admin'
                  : msg.senderRole === 'driver'
                  ? 'Driver'
                  : 'Buyer';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 mb-0.5 px-1">
                    <span className="font-semibold">{msg.senderName}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-[9px] font-bold">
                      {roleBadge}
                    </span>
                    <span className="tabular-nums">{formatTime(msg.createdAtMs)}</span>
                  </div>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed break-words ${
                      mine
                        ? 'bg-[#013880] text-white rounded-br-sm'
                        : 'bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Replies */}
        {canChat && (
          <div className="px-3 pt-2 bg-white dark:bg-[#0f172a] border-t border-slate-200/70 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {QUICK_REPLIES[senderRole].map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => setDraft(reply)}
                className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {reply}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="p-3 bg-white dark:bg-[#0f172a] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={!canChat || sending}
            maxLength={500}
            placeholder={
              canChat
                ? 'Tulis pesan ke driver / pelanggan...'
                : 'Sesi chat belum tersedia'
            }
            className="flex-1 h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
          />
          <button
            type="submit"
            disabled={!canChat || sending || !draft.trim()}
            className="h-10 px-4 rounded-xl bg-[#013880] hover:bg-[#00285c] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            Kirim
          </button>
        </form>
      </div>
    </div>
  );
}
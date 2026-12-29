import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  ImagePlus,
  Loader2,
  MessageCircle,
  QrCode,
  Send,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { playChime, sendBrowserNotification } from '../lib/sfx';
import type {
  OrderChatRole,
  OrderMessageRecord,
  OrderRecord,
  QrisPaymentStatus,
} from '../types';

interface OrderChatModalProps {
  open: boolean;
  order: OrderRecord | null;
  user: User | null;
  isAdmin: boolean;
  isDriver: boolean;
  driverDisplayName?: string;
  qrisImageUrl?: string;
  onClose: () => void;
  onToast: (msg: string) => void;
  onClaimQris?: (order: OrderRecord) => Promise<void>;
  onVerifyQris?: (order: OrderRecord) => Promise<void>;
}

type ChatMessageWithImage = OrderMessageRecord & {
  imageUrl?: string;
};

interface PaymentProofDoc {
  imageDataUrl: string;
  mimeType?: string;
}

const DEFAULT_QRIS_IMAGE_URL = '/qris-maride.jpg';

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

function isQrisRelevantOrder(order: OrderRecord): boolean {
  const hay = `${order.serviceName} ${order.notes || ''} ${order.paymentMethod || ''}`.toLowerCase();
  return hay.includes('qris') || hay.includes('jastip') || hay.includes('belanja');
}

function getQrisStatus(order: OrderRecord): QrisPaymentStatus {
  if (order.qrisPaymentStatus === 'verified') return 'verified';
  if (order.qrisPaymentStatus === 'buyer_claimed') return 'buyer_claimed';
  return 'unpaid';
}

function getQrisBadgeMeta(status: QrisPaymentStatus): {
  label: string;
  className: string;
} {
  if (status === 'verified') {
    return {
      label: 'QRIS Terverifikasi',
      className:
        'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    };
  }
  if (status === 'buyer_claimed') {
    return {
      label: 'Menunggu Cek Bukti QRIS',
      className:
        'bg-blue-50 text-[#013880] border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-200 dark:border-blue-800/70',
    };
  }
  return {
    label: 'Belum Bayar QRIS',
    className:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-[#EAA32A] dark:border-amber-800/60',
  };
}

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function compressImageFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Format gambar tidak didukung.'));
    el.src = dataUrl;
  });

  const maxWidth = 800;
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia.');

  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.65;
  let output = canvas.toDataURL('image/jpeg', quality);
  while (output.length > 340000 && quality > 0.3) {
    quality -= 0.1;
    output = canvas.toDataURL('image/jpeg', quality);
  }

  if (output.length > 350000) {
    throw new Error('Ukuran foto nota terlalu besar. Coba ambil ulang lebih dekat.');
  }

  return output;
}

export function OrderChatModal({
  open,
  order,
  user,
  isAdmin,
  isDriver,
  driverDisplayName,
  qrisImageUrl,
  onClose,
  onToast,
  onClaimQris,
  onVerifyQris,
}: OrderChatModalProps) {
  const [messages, setMessages] = useState<ChatMessageWithImage[]>([]);
  const [privateProof, setPrivateProof] = useState<PaymentProofDoc | null>(null);
  const [draft, setDraft] = useState('');
  const [imageDraft, setImageDraft] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [qrisModalOpen, setQrisModalOpen] = useState(false);
  const [qrisImgBroken, setQrisImgBroken] = useState(false);
  const [sending, setSending] = useState(false);
  const [qrisBusy, setQrisBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const initializedRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());

  const senderRole: OrderChatRole = isAdmin
    ? 'admin'
    : isDriver && order && order.driverUid === user?.uid
    ? 'driver'
    : 'buyer';

  const canViewPrivateProof = Boolean(
    user && order && (isAdmin || order.ownerUid === user.uid)
  );

  // Listener pesan chat
  useEffect(() => {
    if (!open || !order || order.source === 'local' || !user) {
      setMessages([]);
      setImageDraft(null);
      setPreviewImage(null);
      setQrisModalOpen(false);
      setQrisImgBroken(false);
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
        const next: ChatMessageWithImage[] = snap.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt;
          return {
            id: d.id,
            orderId: order.orderId,
            senderUid: String(data.senderUid || ''),
            senderRole: (data.senderRole as OrderChatRole) || 'buyer',
            senderName: String(data.senderName || 'Pengguna'),
            text: String(data.text || ''),
            imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
            createdAtMs: created instanceof Timestamp ? created.toMillis() : Date.now(),
          };
        });

        if (!initializedRef.current) {
          initializedRef.current = true;
          seenIdsRef.current = new Set(next.map((m) => m.id));
        } else {
          const incomingNew = next.filter(
            (m) => !seenIdsRef.current.has(m.id) && m.senderUid !== user.uid
          );
          if (incomingNew.length > 0) {
            const latest = incomingNew[incomingNew.length - 1];
            const summary = latest.text || (latest.imageUrl ? 'Mengirim foto nota' : 'Pesan baru');
            playChime('diambil');
            sendBrowserNotification(
              `Chat Order ${order.orderId}`,
              `${latest.senderName}: ${summary}`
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
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code === 'permission-denied') {
          setChatError('Gagal memuat room chat. Periksa izin Firestore Rules.');
        } else {
          setChatError('Koneksi room chat terganggu. Coba buka ulang.');
        }
      }
    );

    return unsub;
  }, [open, order, user, onToast]);

  // Listener bukti/nota privat QRIS (hanya admin & pemilik order)
  useEffect(() => {
    if (!open || !order || order.source === 'local' || !canViewPrivateProof) {
      setPrivateProof(null);
      return;
    }

    const proofRef = doc(db, 'orders', order.orderId, 'payment_proofs', 'latest');
    const unsub = onSnapshot(
      proofRef,
      (snap) => {
        if (!snap.exists()) {
          setPrivateProof(null);
          return;
        }
        const data = snap.data() as Record<string, unknown>;
        if (typeof data.imageDataUrl === 'string' && data.imageDataUrl.length > 0) {
          setPrivateProof({
            imageDataUrl: data.imageDataUrl,
            mimeType: typeof data.mimeType === 'string' ? data.mimeType : undefined,
          });
        } else {
          setPrivateProof(null);
        }
      },
      () => {
        setPrivateProof(null);
      }
    );

    return unsub;
  }, [open, order, canViewPrivateProof]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, imageDraft, privateProof, open]);

  const receiptCount = useMemo(
    () => messages.filter((m) => Boolean(m.imageUrl)).length + (privateProof ? 1 : 0),
    [messages, privateProof]
  );

  if (!open || !order) return null;

  const canChat = Boolean(user && order.source !== 'local');
  const isOrderActive = order.status === 'MENUNGGU DRIVER' || order.status === 'DIPICKUP';
  const qrisRelevant = isQrisRelevantOrder(order);
  const qrisStatus = getQrisStatus(order);
  const qrisBadge = getQrisBadgeMeta(qrisStatus);
  const resolvedQrisUrl = qrisImageUrl || DEFAULT_QRIS_IMAGE_URL;

  const handleCopyOrderId = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(order.orderId).then(() => {
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1600);
    });
  };

  const handleDeletePrivateProof = async () => {
    if (!canViewPrivateProof || !order || order.source === 'local') return;
    try {
      await deleteDoc(doc(db, 'orders', order.orderId, 'payment_proofs', 'latest'));
      setPrivateProof(null);
      onToast('Bukti nota QRIS dihapus.');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `orders/${order.orderId}/payment_proofs/latest`
      );
    }
  };

  const handleQrisAction = async (mode: 'claim' | 'verify') => {
    if (!canChat || qrisBusy) return;

    if (mode === 'verify') {
      if (!isAdmin) return;
      if (receiptCount === 0) {
        const ok = window.confirm(
          'Belum ada foto nota/bukti bayar. Yakin ingin menandai QRIS sebagai Terverifikasi?'
        );
        if (!ok) return;
      }
    }

    setQrisBusy(true);
    setChatError(null);
    try {
      if (mode === 'claim' && onClaimQris) {
        await onClaimQris(order);
        await addDoc(collection(db, 'orders', order.orderId, 'messages'), {
          orderId: order.orderId,
          senderUid: user!.uid,
          senderRole: 'buyer',
          senderName: (order.customerName || 'Pelanggan').slice(0, 60),
          text:
            receiptCount > 0
              ? 'Saya sudah klaim bayar QRIS (bukti foto sudah dikirim). Mohon dicek ya.'
              : 'Saya sudah klaim bayar QRIS. Saya kirimkan foto bukti/nota ya.',
          createdAt: serverTimestamp(),
        });
        setQrisModalOpen(false);
      } else if (mode === 'verify' && onVerifyQris) {
        await onVerifyQris(order);
        if (privateProof) {
          try {
            await deleteDoc(doc(db, 'orders', order.orderId, 'payment_proofs', 'latest'));
            setPrivateProof(null);
          } catch {
            // abaikan jika sudah terhapus
          }
        }
        await addDoc(collection(db, 'orders', order.orderId, 'messages'), {
          orderId: order.orderId,
          senderUid: user!.uid,
          senderRole: 'admin',
          senderName: (
            driverDisplayName ||
            user!.displayName ||
            'Admin MaRide'
          ).slice(0, 60),
          text: 'Pembayaran QRIS sudah diverifikasi & bukti nota dihapus.',
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      setChatError('Gagal memperbarui status QRIS. Periksa izin Firestore Rules.');
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
    } finally {
      setQrisBusy(false);
    }
  };

  const handleImagePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canChat) return;

    if (!file.type.startsWith('image/')) {
      setChatError('Pilih file gambar (JPG/PNG/WEBP).');
      return;
    }

    setChatError(null);
    try {
      const compressed = await compressImageFile(file);
      setImageDraft(compressed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses gambar.';
      setChatError(msg);
      onToast(msg);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canChat || !user || sending) return;

    const cleanText = draft.trim().slice(0, 500);
    const cleanImage = imageDraft || '';
    if (!cleanText && !cleanImage) return;

    const senderName =
      senderRole === 'admin'
        ? 'Admin MaRide'
        : senderRole === 'driver'
        ? (driverDisplayName || user.displayName || 'Driver MaRide').slice(0, 60)
        : (order.customerName || 'Pelanggan').slice(0, 60);

    setSending(true);
    setChatError(null);
    try {
      const payload: Record<string, unknown> = {
        orderId: order.orderId,
        senderUid: user.uid,
        senderRole,
        senderName,
        text: cleanText || (cleanImage ? 'Nota jastip' : ''),
        createdAt: serverTimestamp(),
      };
      if (cleanImage) {
        payload.imageUrl = cleanImage;
      }

      await addDoc(collection(db, 'orders', order.orderId, 'messages'), payload);
      setDraft('');
      setImageDraft(null);
    } catch (err) {
      setChatError('Pesan/nota gagal terkirim. Periksa izin room chat & Firestore Rules.');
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
      <div className="w-full sm:max-w-lg h-[84dvh] sm:h-[620px] bg-white dark:bg-[#0f172a] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-2xl">
        {/* Header Dispatch */}
        <header className="relative overflow-hidden px-4 py-3.5 bg-[#013880] text-white flex items-center justify-between gap-3 shrink-0">
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#012a63] via-[#013880] to-[#001a3d]"
            aria-hidden="true"
          />
          <div className="relative z-10 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#EAA32A]">
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                Room Chat
              </span>
              <button
                type="button"
                onClick={handleCopyOrderId}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 text-[11px] font-mono tabular-nums cursor-pointer transition-colors"
                title="Salin ID Order"
              >
                {copiedId ? (
                  <Check className="w-3 h-3 text-emerald-300" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                {order.orderId}
              </button>
            </div>
            <div className="text-sm font-bold truncate mt-0.5">{order.serviceName}</div>
            <p className="text-[11px] text-blue-100/85 truncate">
              {order.driverName && order.driverName !== '-'
                ? `Partner: ${order.driverName}`
                : 'Menunggu partner'}{' '}
              · {order.pickupAddress}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="relative z-10 w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            aria-label="Tutup room chat"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Privacy Notice */}
        <div className="px-4 py-2 bg-blue-50/90 dark:bg-blue-950/30 border-b border-blue-200/70 dark:border-blue-900/60 text-[11px] text-slate-700 dark:text-slate-300 flex items-center gap-2 shrink-0">
          <Shield className="w-3.5 h-3.5 text-[#013880] dark:text-[#EAA32A] shrink-0" />
          <span>Nomor WA disembunyikan. Bukti QRIS privat hanya terlihat oleh Admin &amp; Buyer.</span>
        </div>

        {/* Status & Verifikasi QRIS */}
        {qrisRelevant && canChat && (
          <div className="px-4 py-2 bg-white dark:bg-[#111827] border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${qrisBadge.className}`}
              >
                {qrisStatus === 'verified' ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <QrCode className="w-3 h-3" />
                )}
                {qrisBadge.label}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {receiptCount > 0 ? `${receiptCount} foto nota` : 'Belum ada foto nota'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {isOrderActive && qrisStatus !== 'verified' && (
                <button
                  type="button"
                  onClick={() => {
                    setQrisImgBroken(false);
                    setQrisModalOpen(true);
                  }}
                  className="h-7 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  Lihat QRIS
                </button>
              )}

              {senderRole === 'buyer' && qrisStatus === 'unpaid' && onClaimQris && (
                <button
                  type="button"
                  disabled={qrisBusy}
                  onClick={() => void handleQrisAction('claim')}
                  className="h-7 px-2.5 rounded-lg bg-[#013880] hover:bg-[#00285c] disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Saya Sudah Bayar QRIS
                </button>
              )}

              {isAdmin && qrisStatus !== 'verified' && onVerifyQris && (
                <button
                  type="button"
                  disabled={qrisBusy}
                  onClick={() => void handleQrisAction('verify')}
                  className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Verifikasi QRIS
                </button>
              )}
            </div>
          </div>
        )}

        {/* Inline Error Banner */}
        {chatError && (
          <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/50 border-b border-rose-200 dark:border-rose-800/70 text-[11px] font-semibold text-rose-700 dark:text-rose-300 shrink-0">
            {chatError}
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 bg-[#f2f5fa] dark:bg-[#0b101b]">
          {/* Kartu Bukti/Nota Privat QRIS */}
          {canViewPrivateProof && privateProof && (
            <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-amber-900 dark:text-[#EAA32A]">
                  Bukti Transfer QRIS Privat (Admin &amp; Buyer)
                </span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => void handleDeletePrivateProof()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Hapus Bukti
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewImage(privateProof.imageDataUrl)}
                className="block rounded-xl overflow-hidden border border-amber-300/60 cursor-pointer"
              >
                <img
                  src={privateProof.imageDataUrl}
                  alt="Bukti transfer QRIS privat"
                  className="max-h-52 w-auto object-contain bg-white"
                />
              </button>
            </div>
          )}

          {order.source === 'local' ? (
            <div className="text-center text-xs text-slate-500 dark:text-slate-400 py-10">
              Room chat hanya tersedia untuk pesanan yang tersimpan di server.
            </div>
          ) : loading ? (
            <div className="text-center text-xs text-slate-500 dark:text-slate-400 py-10">
              Memuat percakapan...
            </div>
          ) : messages.length === 0 && !privateProof ? (
            <div className="text-center text-xs text-slate-500 dark:text-slate-400 py-10">
              Belum ada pesan. Mulai koordinasi titik jemput atau kirim foto nota jastip.
            </div>
          ) : (
            messages.map((msg) => {
              const mine = user ? msg.senderUid === user.uid : false;
              const roleBadge =
                msg.senderRole === 'admin'
                  ? 'Admin'
                  : msg.senderRole === 'driver'
                  ? 'Partner'
                  : 'Buyer';
              const roleStyle =
                msg.senderRole === 'admin'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-[#EAA32A]'
                  : msg.senderRole === 'driver'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-blue-100 text-[#013880] dark:bg-blue-950/60 dark:text-blue-200';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 mb-1 px-1">
                    <span className="font-semibold">{msg.senderName}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${roleStyle}`}>
                      {roleBadge}
                    </span>
                    <span className="tabular-nums">{formatTime(msg.createdAtMs)}</span>
                  </div>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed break-words space-y-1.5 ${
                      mine
                        ? 'bg-[#013880] text-white rounded-br-sm'
                        : 'bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 rounded-bl-sm'
                    }`}
                  >
                    {msg.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewImage(msg.imageUrl || null)}
                        className="block rounded-xl overflow-hidden border border-black/10 cursor-pointer"
                      >
                        <img
                          src={msg.imageUrl}
                          alt="Nota jastip"
                          className="max-h-52 w-auto object-cover"
                        />
                      </button>
                    )}
                    {msg.text && <div>{msg.text}</div>}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Replies */}
        {canChat && (
          <div className="px-3 pt-2.5 bg-white dark:bg-[#0f172a] border-t border-slate-200/70 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {QUICK_REPLIES[senderRole].map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => setDraft(reply)}
                className="h-7 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {reply}
              </button>
            ))}
          </div>
        )}

        {/* Image Preview Before Send */}
        {imageDraft && (
          <div className="px-3 pt-2.5 bg-white dark:bg-[#0f172a] flex items-center gap-2.5 shrink-0">
            <img
              src={imageDraft}
              alt="Preview nota"
              className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                Foto nota siap dikirim
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Boleh tambah catatan di sebelah atau langsung kirim.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setImageDraft(null)}
              className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 text-xs font-semibold cursor-pointer"
            >
              Hapus
            </button>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="p-3 bg-white dark:bg-[#0f172a] flex items-center gap-1.5 shrink-0"
        >
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleImagePicked}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleImagePicked}
            className="hidden"
          />

          <button
            type="button"
            disabled={!canChat || sending}
            onClick={() => galleryInputRef.current?.click()}
            className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            aria-label="Upload gambar nota dari galeri"
            title="Upload gambar"
          >
            <ImagePlus className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={!canChat || sending}
            onClick={() => cameraInputRef.current?.click()}
            className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            aria-label="Ambil foto nota dengan kamera"
            title="Gunakan kamera"
          >
            <Camera className="w-4 h-4" />
          </button>

          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={!canChat || sending}
            maxLength={500}
            placeholder={
              canChat
                ? 'Tulis pesan atau catatan nota...'
                : 'Sesi chat belum tersedia'
            }
            className="flex-1 min-w-0 h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-base sm:text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
          />
          <button
            type="submit"
            disabled={!canChat || sending || (!draft.trim() && !imageDraft)}
            className="h-10 px-3.5 rounded-xl bg-[#013880] hover:bg-[#00285c] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            {sending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            {sending ? 'Kirim...' : 'Kirim'}
          </button>
        </form>
      </div>

      {/* QRIS Payment Modal */}
      {qrisModalOpen && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/75 flex items-center justify-center p-4"
          onClick={() => setQrisModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 p-4 space-y-3.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[#013880] dark:text-[#EAA32A]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Pembayaran QRIS MaRide
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrisModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
                aria-label="Tutup QRIS"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 p-3 flex flex-col items-center justify-center min-h-[210px]">
              {!qrisImgBroken ? (
                <img
                  src={resolvedQrisUrl}
                  alt="Kode QRIS MaRide"
                  onError={() => setQrisImgBroken(true)}
                  className="max-h-56 w-auto rounded-lg object-contain"
                />
              ) : (
                <div className="text-center space-y-1.5 px-2">
                  <AlertTriangle className="w-6 h-6 text-amber-500 mx-auto" />
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Gambar QRIS belum dipasang di <code>public/qris-maride.jpg</code>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Minta QRIS terbaru ke admin/partner di chat ini, lalu kirim foto bukti bayar.
                  </p>
                </div>
              )}
            </div>

            <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between">
                <span>ID Order</span>
                <span className="font-mono font-bold">{order.orderId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Estimasi Nominal</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {order.priceRaw > 0 ? formatRupiah(order.priceRaw) : order.estimatedPrice}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-amber-800 dark:text-[#EAA32A] bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 rounded-xl px-3 py-2">
              Status QRIS belum otomatis terhubung ke bank. Setelah bayar, kirim foto bukti/nota di chat lalu klik klaim.
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setQrisModalOpen(false);
                  galleryInputRef.current?.click();
                }}
                className="flex-1 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer"
              >
                Upload Bukti
              </button>
              {senderRole === 'buyer' && qrisStatus === 'unpaid' && onClaimQris && (
                <button
                  type="button"
                  disabled={qrisBusy}
                  onClick={() => void handleQrisAction('claim')}
                  className="flex-1 h-9 rounded-xl bg-[#013880] hover:bg-[#00285c] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  Saya Sudah Bayar QRIS
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[90] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
            aria-label="Tutup preview nota"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={previewImage}
            alt="Preview nota penuh"
            className="max-h-[85dvh] max-w-full rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
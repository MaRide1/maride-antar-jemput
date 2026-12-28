import { signInAnonymously, type User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export interface PaymentProofDoc {
  orderId: string;
  ownerUid: string;
  imageDataUrl: string;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  fileSizeBytes?: number;
}

const MAX_PROOF_CHARS = 890_000;

export async function ensureBuyerAuth(): Promise<User> {
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

function resolveMimeType(file: File): 'image/jpeg' | 'image/png' | 'image/webp' {
  if (file.type === 'image/png') return 'image/png';
  if (file.type === 'image/webp') return 'image/webp';
  return 'image/jpeg';
}

async function encodeImageToDataUrl(
  file: File,
  maxWidth: number,
  quality: number
): Promise<{
  imageDataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  fileSizeBytes: number;
}> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / Math.max(1, bitmap.width));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Canvas tidak tersedia di browser ini.');
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const mimeType = resolveMimeType(file);
  const imageDataUrl = canvas.toDataURL(mimeType, quality);
  return {
    imageDataUrl,
    mimeType,
    fileSizeBytes: imageDataUrl.length,
  };
}

export async function compressProofToDataUrl(
  file: File
): Promise<{
  imageDataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  fileSizeBytes: number;
}> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format bukti transfer harus JPG, PNG, atau WebP.');
  }

  const attempts: { maxWidth: number; quality: number }[] = [
    { maxWidth: 1024, quality: 0.72 },
    { maxWidth: 800, quality: 0.62 },
    { maxWidth: 640, quality: 0.52 },
    { maxWidth: 512, quality: 0.45 },
  ];

  let lastResult = await encodeImageToDataUrl(file, 1024, 0.72);
  if (lastResult.fileSizeBytes <= MAX_PROOF_CHARS) {
    return lastResult;
  }

  for (const attempt of attempts.slice(1)) {
    lastResult = await encodeImageToDataUrl(file, attempt.maxWidth, attempt.quality);
    if (lastResult.fileSizeBytes <= MAX_PROOF_CHARS) {
      return lastResult;
    }
  }

  throw new Error(
    'Ukuran bukti transfer terlalu besar. Silakan crop atau pilih foto yang lebih ringan.'
  );
}

export async function saveOrderPaymentProof(
  orderId: string,
  ownerUid: string,
  file: File
): Promise<string> {
  const activeUser = await ensureBuyerAuth();
  const effectiveOwnerUid = activeUser.uid || ownerUid;
  const proofPath = `orders/${orderId}/payment_proofs/latest`;

  try {
    const orderSnap = await getDoc(doc(db, 'orders', orderId));
    if (!orderSnap.exists()) {
      throw new Error('Order belum tersimpan di server (masih lokal).');
    }

    const orderData = orderSnap.data() as Record<string, unknown>;
    const orderOwnerUid = String(orderData.ownerUid || '');
    if (orderOwnerUid && orderOwnerUid !== effectiveOwnerUid) {
      throw new Error('Sesi akun tidak cocok dengan pemilik order.');
    }

    const compressed = await compressProofToDataUrl(file);
    const proofRef = doc(db, 'orders', orderId, 'payment_proofs', 'latest');
    const existingSnap = await getDoc(proofRef);

    if (!existingSnap.exists()) {
      await setDoc(proofRef, {
        orderId,
        ownerUid: effectiveOwnerUid,
        ...compressed,
        uploadedAt: serverTimestamp(),
      });
      return effectiveOwnerUid;
    }

    await updateDoc(proofRef, {
      orderId,
      ownerUid: effectiveOwnerUid,
      ...compressed,
      updatedAt: serverTimestamp(),
    });
    return effectiveOwnerUid;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, proofPath);
    throw error;
  }
}

export async function getOrderPaymentProof(
  orderId: string
): Promise<PaymentProofDoc | null> {
  const proofPath = `orders/${orderId}/payment_proofs/latest`;
  const proofRef = doc(db, 'orders', orderId, 'payment_proofs', 'latest');

  try {
    const snap = await getDoc(proofRef);
    if (!snap.exists()) return null;
    return snap.data() as PaymentProofDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, proofPath);
    throw error;
  }
}

export async function deleteOrderPaymentProof(orderId: string): Promise<void> {
  const proofPath = `orders/${orderId}/payment_proofs/latest`;
  const proofRef = doc(db, 'orders', orderId, 'payment_proofs', 'latest');

  try {
    const snap = await getDoc(proofRef);
    if (!snap.exists()) return;
    await deleteDoc(proofRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, proofPath);
    throw error;
  }
}

export async function verifyQrisAndPurgeProof(
  orderId: string,
  verifiedByUid: string
): Promise<void> {
  const orderPath = `orders/${orderId}`;
  const orderRef = doc(db, 'orders', orderId);
  const nowMs = Date.now();

  try {
    await updateDoc(orderRef, {
      qrisPaymentStatus: 'verified',
      qrisVerifiedAtMs: nowMs,
      qrisVerifiedByUid: verifiedByUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, orderPath);
    throw error;
  }

  await deleteOrderPaymentProof(orderId);
}
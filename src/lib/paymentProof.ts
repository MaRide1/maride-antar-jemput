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
  mimeType?: string;
  fileSizeBytes?: number;
}

const MAX_PROOF_CHARS = 900_000;

export async function ensureBuyerAuth(): Promise<User> {
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

async function encodeImageToDataUrl(
  file: File,
  maxWidth: number,
  quality: number
): Promise<{ imageDataUrl: string; mimeType: string; fileSizeBytes: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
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

  const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const imageDataUrl = canvas.toDataURL(mimeType, quality);
  return {
    imageDataUrl,
    mimeType,
    fileSizeBytes: imageDataUrl.length,
  };
}

export async function compressProofToDataUrl(
  file: File
): Promise<{ imageDataUrl: string; mimeType: string; fileSizeBytes: number }> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format bukti transfer harus JPG, PNG, atau WebP.');
  }

  const attempts: { maxWidth: number; quality: number }[] = [
    { maxWidth: 1024, quality: 0.72 },
    { maxWidth: 800, quality: 0.62 },
    { maxWidth: 640, quality: 0.52 },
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

  throw new Error('Ukuran bukti transfer terlalu besar. Silakan crop atau pilih foto yang lebih ringan.');
}

export async function saveOrderPaymentProof(
  orderId: string,
  ownerUid: string,
  file: File
): Promise<string> {
  const activeUser = await ensureBuyerAuth();
  const effectiveOwnerUid = ownerUid || activeUser.uid;
  const compressed = await compressProofToDataUrl(file);
  const proofPath = `orders/${orderId}/payment_proofs/latest`;
  const proofRef = doc(db, 'orders', orderId, 'payment_proofs', 'latest');

  try {
    const existingSnap = await getDoc(proofRef);

    if (!existingSnap.exists()) {
      await setDoc(proofRef, {
        orderId,
        ownerUid: effectiveOwnerUid,
        ...compressed,
        uploadedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return effectiveOwnerUid;
    }

    await setDoc(
      proofRef,
      {
        ...compressed,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return effectiveOwnerUid;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, proofPath);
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
  }

  await deleteOrderPaymentProof(orderId);
}
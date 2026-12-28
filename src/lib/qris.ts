export const STATIC_QRIS =
  '00020101021126610014COM.GO-JEK.WWW01189360091432651949820210G2651949820303UMI51440014ID.CO.QRIS.WWW0215ID10254058943000303UMI5204472253033605802ID5920MaRide, Travel & Tur6006MALANG61056521562070703A0163042A99';

function crc16ccitt(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function generateDynamicQris(amount: number, baseQris: string = STATIC_QRIS): string {
  const clean = baseQris.trim();
  if (!clean) return clean;

  const cleanAmount = Math.round(amount);
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) return clean;

  // Buang tag CRC 6304 + 4 hex di paling belakang
  const withoutCrc = clean.replace(/6304[0-9A-Fa-f]{4}$/, '');
  // Ubah tag 010211 (statis) menjadi 010212 (dinamis)
  const dynamicHeader = withoutCrc.replace('010211', '010212');

  // Sisipkan tag nominal (54) tepat sebelum kode negara (5802ID)
  const amountStr = String(cleanAmount);
  const amountTag = `54${String(amountStr.length).padStart(2, '0')}${amountStr}`;
  const payload = dynamicHeader.includes('5802ID')
    ? dynamicHeader.replace('5802ID', `${amountTag}5802ID`)
    : `${dynamicHeader}${amountTag}`;

  const forCrc = `${payload}6304`;
  return `${forCrc}${crc16ccitt(forCrc)}`;
}
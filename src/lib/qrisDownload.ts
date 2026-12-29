export async function downloadOrShareQrisImage(
  imageUrl: string,
  fileName = 'qris-maride.jpg'
): Promise<'shared' | 'downloaded'> {
  const response = await fetch(imageUrl, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Gagal mengambil gambar QRIS.');
  }
  const blob = await response.blob();
  const mimeType = blob.type || 'image/jpeg';
  const file = new File([blob], fileName, { type: mimeType });

  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    await nav.share({
      files: [file],
      title: 'QRIS MaRide',
    });
    return 'shared';
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return 'downloaded';
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
  }
}

// ISBN barcode scanning on Android with Google's code scanner (ML Kit). The scanner runs in
// Google Play services, so the app needs no camera permission. Elsewhere it isn't offered.
import { Capacitor } from '@capacitor/core';
import { normaliseIsbn } from './isbn';

export const canScan = () => Capacitor.getPlatform() === 'android';

export type ScanResult = { isbn: string } | { problem: 'cancelled' | 'not_isbn' | 'unavailable'; raw?: string };

export async function scanIsbn(): Promise<ScanResult> {
  if (!canScan()) return { problem: 'unavailable' };
  try {
    const { BarcodeScanner, BarcodeFormat } = await import('@capacitor-mlkit/barcode-scanning');
    const avail = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable().catch(() => ({ available: true }));
    if (!avail.available) {
      await BarcodeScanner.installGoogleBarcodeScannerModule().catch(() => undefined);
      return { problem: 'unavailable' };
    }
    const { barcodes } = await BarcodeScanner.scan({ formats: [BarcodeFormat.Ean13, BarcodeFormat.UpcA] });
    const raw = barcodes[0]?.rawValue ?? '';
    if (!raw) return { problem: 'cancelled' };
    const isbn = normaliseIsbn(raw);
    return isbn ? { isbn } : { problem: 'not_isbn', raw };
  } catch (e) {
    return { problem: /cancel/i.test(String(e)) ? 'cancelled' : 'unavailable' };
  }
}

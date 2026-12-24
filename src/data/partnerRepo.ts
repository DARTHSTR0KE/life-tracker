import { cleanCapture } from '../rules/capture';
import type { PartnerGroup } from '../rules/partner';
import { newRow, now, touched } from './base';
import { db, type PartnerNote } from './db';

/** Notes about your partner (Phase 4b). Synced like every other table; deletes are soft. */

export async function addPartnerNote(category: PartnerGroup, text: string): Promise<PartnerNote | null> {
  const t = cleanCapture(text, 500);
  if (!t) return null;
  const row: PartnerNote = { ...newRow(), category, text: t };
  await db.partner_notes.add(row);
  return row;
}

/** Edit the text or move it to another group. Empty text deletes the note. */
export async function updatePartnerNote(id: string, patch: { text?: string; category?: PartnerGroup }): Promise<void> {
  if (patch.text !== undefined) {
    const t = cleanCapture(patch.text, 500);
    if (!t) return deletePartnerNote(id);
    patch = { ...patch, text: t };
  }
  await db.partner_notes.update(id, touched(patch));
}

export async function deletePartnerNote(id: string): Promise<void> {
  await db.partner_notes.update(id, touched({ deleted_at: now().toISOString() }));
}
/** Undo for Delete. */
export async function restorePartnerNote(id: string): Promise<void> {
  await db.partner_notes.update(id, touched({ deleted_at: null }));
}

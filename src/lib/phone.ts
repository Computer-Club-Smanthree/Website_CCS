/** Normalizes Indonesian phone numbers to a consistent local form (08...). */
export function normalizeIndonesianPhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;
  let local = digits;
  if (local.startsWith("62")) local = "0" + local.slice(2);
  if (!/^08\d{8,11}$/.test(local)) return null;
  return local;
}

/** Converts a normalized local number to the international form used by WhatsApp. */
export function toWhatsAppNumber(value: string): string | null {
  const normalized = normalizeIndonesianPhone(value);
  if (!normalized) return null;
  return "62" + normalized.slice(1);
}

/**
 * Share text from the browser: the phone's share sheet where there is one, otherwise the clipboard.
 * Returns what to tell the person, or null when they closed the share sheet.
 */
export async function shareText(text: string, copied = "Copied. Paste it into your group text."): Promise<string | null> {
  try {
    if (navigator.share) { await navigator.share({ text }); return "Shared."; }
    await navigator.clipboard.writeText(text);
    return copied;
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return null;
    try { await navigator.clipboard.writeText(text); return copied; }
    catch { return `Copy this into your group text: ${text}`; }
  }
}

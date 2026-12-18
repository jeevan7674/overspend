import type { FormLine } from "./workload-form";

const KEY = "overspend:draft:v1";

/**
 * The form is saved in this browser only (localStorage), so a reload keeps it.
 * Storage can be missing, full or blocked (private mode, embedded frames), so
 * every access is guarded and failure just means "no saved draft".
 */
export function loadDraft(): FormLine[] | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed as FormLine[];
  } catch {
    return null;
  }
}

export function saveDraft(lines: FormLine[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Storage unavailable: the form still works, it just won't survive a reload.
  }
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

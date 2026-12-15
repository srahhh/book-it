import { Check } from "./icons";

export type Save = "idle" | "saving" | "saved" | { error: string };

/** The inline "Saved" tick for screens that save as you go (no Save buttons on Profile or Club). */
export function SaveStatus({ state, id }: { state: Save; id?: string }) {
  const err = typeof state === "object" ? state.error : null;
  return (
    <p className={`savestate${err ? " error" : ""}`} role="status" id={id}>
      {err ? err : state === "saving" ? "Saving…" : state === "saved" ? <><Check size={14} stroke={2} />Saved</> : null}
    </p>
  );
}

/** Runs a save and reports it: saving, then Saved (which fades after a few seconds), or the error. */
export async function track(set: (s: Save) => void, run: () => PromiseLike<{ error: unknown }>, friendly: (e: unknown) => string) {
  set("saving");
  const { error } = await run();
  if (error) { set({ error: friendly(error) }); return false; }
  set("saved");
  setTimeout(() => set("idle"), 2500);
  return true;
}

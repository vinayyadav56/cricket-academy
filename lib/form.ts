/** Standard result shape returned by server actions to client forms. */
export type FormState = { ok?: boolean; error?: string; message?: string };

export const formError = (error: string): FormState => ({ ok: false, error });
export const formOk = (message?: string): FormState => ({ ok: true, message });

/** Wrap a server-action body so thrown errors become a FormState. */
export async function runAction(fn: () => Promise<void | FormState>): Promise<FormState> {
  try {
    const res = await fn();
    return res ?? formOk();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong";
    return formError(message);
  }
}

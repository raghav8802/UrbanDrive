export type FormState = { ok?: string; error?: string; errors?: Record<string, string> };
export type FormAction = (prev: FormState, data: FormData) => Promise<FormState>;

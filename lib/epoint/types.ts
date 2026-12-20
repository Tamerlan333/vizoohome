/** Shapes from developer.epoint.az. Only AZN is supported; languages az | en | ru. */
export type EpointLang = "az" | "en" | "ru";
export type EpointStatus = "new" | "success" | "returned" | "failed" | "error" | "server_error";
export interface CreatePaymentParams { amount: number; order_id: string; description?: string; language: EpointLang; success_redirect_url?: string; error_redirect_url?: string; is_installment?: 0 | 1; other_attr?: unknown[] }
export interface CreatePaymentResponse { status: "success" | "error"; redirect_url?: string; transaction?: string; message?: string; trace_id?: string }
/** Decoded `data` of the server-to-server callback (result_url) and of /get-status. */
export interface EpointResult { order_id?: string; status: EpointStatus; code?: string; message?: string; transaction?: string; bank_transaction?: string; bank_response?: string; operation_code?: "001" | "100" | string; rrn?: string; card_name?: string; card_mask?: string; amount?: number; other_attr?: unknown; trace_id?: string }
/** What the browser sends to our /api/epoint/create: only WHICH credit package. The price comes from the database, never from the browser. */
export interface StartPaymentInput { packageId: number; language?: EpointLang }
export interface StartPaymentResult { ok: boolean; redirectUrl?: string; error?: "not_configured" | "auth" | "invalid" | "failed" | "network" }

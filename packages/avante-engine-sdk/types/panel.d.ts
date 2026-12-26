export declare const TOOL_STATUSES: readonly string[];
export declare const APPROVAL_MODES: readonly string[];
export declare function normalizeApprovalMode(mode?: string): string;
export declare function cycleApprovalMode(mode?: string): string;
export declare function formatTimer(ms: number): string;
export interface ToolCall { id: string; name: string; args: unknown; status: string; mode: string; startedAt: number; endedAt: number | null; result: unknown; }
export declare function createToolCall(input: { id: string; name: string; args?: unknown; startedAt?: number; status?: string; mode?: string }): ToolCall;
export declare function startToolCall(call: ToolCall, options?: { now?: number }): ToolCall;
export declare function finishToolCall(call: ToolCall, options?: { ok?: boolean; result?: unknown; now?: number }): ToolCall;
export declare function toolCallView(call: ToolCall, now?: number): { id: string; name: string; status: string; statusText: string; elapsedMs: number; timer: string; mode: string; argsText: string; resultText: string };
export declare function escapeHtml(value: unknown): string;
export declare function renderToolCallCard(call: ToolCall, now?: number): string;
export declare function toolCallText(call: ToolCall, now?: number): string;
export interface ApprovalItem { id: string; title: string; detail: string; action: string; undoable: boolean; mode: string; status: string; decision: "yes" | "no" | null; createdAt: number; decidedAt: number | null; decidedBy: string; }
export interface ApprovalInbox { items: ApprovalItem[]; }
export declare function createApprovalInbox(items?: Partial<ApprovalItem>[]): ApprovalInbox;
export declare function addApproval(inbox: ApprovalInbox, input: { id: string; title: string; detail?: string; action?: string; undoable?: boolean; mode?: string; now?: number }): ApprovalInbox;
export declare function pendingApprovals(inbox: ApprovalInbox): ApprovalItem[];
export declare function decidedApprovals(inbox: ApprovalInbox): ApprovalItem[];
export declare function decideApproval(inbox: ApprovalInbox, id: string, decision: "yes" | "no", options?: { by?: string; now?: number }): ApprovalInbox;
export declare function undoApproval(inbox: ApprovalInbox, id: string): ApprovalInbox;
export declare function reopenApproval(inbox: ApprovalInbox, id: string): ApprovalInbox;
export declare function approvalAction(inbox: ApprovalInbox, id: string, action: "yes" | "no" | "undo" | "reopen", options?: { by?: string; now?: number }): ApprovalInbox;
export declare function approvalInboxText(inbox: ApprovalInbox): string;
export declare function renderApprovalInbox(inbox: ApprovalInbox): string;
export declare function parseApprovalReply(text: string): "yes" | "no" | null;

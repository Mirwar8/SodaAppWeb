export type AuditAction =
  | "create"
  | "update"
  | "void"
  | "return"
  | "login"
  | "seed";

export type AuditResource =
  | "sale"
  | "purchase"
  | "expense"
  | "service"
  | "product"
  | "user"
  | "system";

export interface AuditLog {
  id: string;
  resource: AuditResource;
  resourceId?: string;
  action: AuditAction;
  actorId: string;
  actorName?: string;
  actorRole?: string;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

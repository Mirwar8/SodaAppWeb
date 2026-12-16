import { auditRepository } from "@/features/audit/repositories/audit.repository";
import type { AuditAction, AuditLog, AuditResource } from "@/features/audit/types/audit.types";
import type { SessionUser } from "@/lib/auth/types";

export const auditService = {
  async log(params: {
    resource: AuditResource;
    resourceId?: string;
    action: AuditAction;
    actor: Pick<SessionUser, "id" | "name" | "role"> | { id: string; name?: string; role?: string };
    summary: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    try {
      await auditRepository.record({
        resource: params.resource,
        resourceId: params.resourceId,
        action: params.action,
        actorId: params.actor.id,
        actorName: params.actor.name,
        actorRole: params.actor.role,
        summary: params.summary,
        metadata: params.metadata,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      // No bloquea operación principal si falla escritura auxiliar de auditoría, pero deja traza en log de servidor.
      console.error("[audit] Error registrando audit_log:", err);
    }
  },

  async listRecent(limit = 50): Promise<AuditLog[]> {
    return auditRepository.listRecent(limit);
  },
};

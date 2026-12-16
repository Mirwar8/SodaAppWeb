import { getCurrentUser } from "@/lib/auth/session";
import { UnauthorizedError } from "@/lib/auth/errors";
import { auditService } from "@/features/audit/services/audit.service";
import { servicesRepository } from "@/features/services/repositories/services.repository";
import type {
  CreateServiceInput,
  ServiceStatus,
  UpdateServiceInput,
  UtilityService,
} from "@/features/services/types/services.types";
import { NotFoundError } from "@/features/sales/services/sales.service";

export const servicesService = {
  async listServices(status?: ServiceStatus): Promise<UtilityService[]> {
    return servicesRepository.list(status);
  },

  async createService(input: CreateServiceInput): Promise<UtilityService> {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthorizedError();
    const now = new Date().toISOString();

    const created = await servicesRepository.create({
      name: input.name,
      provider: input.provider,
      cutoffDate: input.cutoffDate,
      paymentDate: input.paymentDate ?? null,
      amountCRC: input.amountCRC,
      status: input.status,
      note: input.note,
      createdAt: now,
      createdBy: actor.id,
      updatedAt: now,
      updatedBy: actor.id,
    });

    await auditService.log({
      resource: "service",
      resourceId: created.id,
      action: "create",
      actor,
      summary: `Servicio ${created.name} (${created.provider}) por ₡${created.amountCRC}.`,
    });

    return created;
  },

  async updateService(id: string, input: UpdateServiceInput): Promise<UtilityService> {
    const actor = await getCurrentUser();
    if (!actor) throw new UnauthorizedError();

    const patch: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
      updatedBy: actor.id,
    };
    if (input.name !== undefined) patch.name = input.name;
    if (input.provider !== undefined) patch.provider = input.provider;
    if (input.cutoffDate !== undefined) patch.cutoffDate = input.cutoffDate;
    if ("paymentDate" in input) patch.paymentDate = input.paymentDate ?? null;
    if (input.amountCRC !== undefined) patch.amountCRC = input.amountCRC;
    if (input.status !== undefined) patch.status = input.status;

    let unsetNote = false;
    if (input.note === null) {
      unsetNote = true;
    } else if (input.note !== undefined) {
      patch.note = input.note;
    }

    const updated = await servicesRepository.update(id, patch, unsetNote);
    if (!updated) throw new NotFoundError("Servicio no encontrado.");

    await auditService.log({
      resource: "service",
      resourceId: updated.id,
      action: "update",
      actor,
      summary: `Servicio ${updated.name} actualizado (${updated.status}).`,
    });

    return updated;
  },
};

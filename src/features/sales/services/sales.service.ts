import { getCurrentUser } from "@/lib/auth/session";
import { UnauthorizedError } from "@/lib/auth/errors";
import type { SessionUser } from "@/lib/auth/types";
import { auditService } from "@/features/audit/services/audit.service";
import { salesRepository } from "@/features/sales/repositories/sales.repository";
import type {
  CreateSaleInput,
  Sale,
  SaleListFilters,
  UpdateSaleInput,
} from "@/features/sales/types/sales.types";

export class NotFoundError extends Error {
  readonly status = 404;
  readonly code = "NOT_FOUND";
  constructor(message = "Venta no encontrada.") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends Error {
  readonly status = 409;
  readonly code = "CONFLICT";
  constructor(message = "Conflicto al procesar la venta.") {
    super(message);
    this.name = "ConflictError";
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

function getActorName(user: SessionUser | null): string | undefined {
  return user?.name || user?.email || undefined;
}

async function requireActor(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    // Salvaguarda: las rutas ya exigen sesión/permiso.
    throw new UnauthorizedError("No se pudo determinar el usuario de la sesión.");
  }
  return user;
}

function normalizeHora(input: CreateSaleInput | UpdateSaleInput): { hora: string | null; horaReportada: boolean } | {} {
  if (!("hora" in input)) return {};
  const hora = input.hora ?? null;
  if (hora === null || hora === "") {
    return { hora: null, horaReportada: false };
  }
  return { hora, horaReportada: true };
}

export const salesService = {
  async listSales(filters: SaleListFilters = {}): Promise<Sale[]> {
    return salesRepository.list(filters);
  },

  async getSaleById(id: string): Promise<Sale> {
    const sale = await salesRepository.getById(id);
    if (!sale) throw new NotFoundError();
    return sale;
  },

  async createSale(input: CreateSaleInput): Promise<Sale> {
    const actor = await requireActor();
    const ts = nowIso();
    const horaNorm = normalizeHora(input);
    const hora = "hora" in horaNorm ? horaNorm.hora : null;
    const horaReportada = "horaReportada" in horaNorm ? horaNorm.horaReportada : false;

    try {
      const created = await salesRepository.create({
        fecha: input.fecha,
        hora,
        horaReportada,
        totalCRC: input.totalCRC,
        metodoPago: input.metodoPago,
        estado: "valida",
        vendedorId: actor.id,
        vendedorNombre: getActorName(actor),
        nota: input.nota,
        createdAt: ts,
        createdBy: actor.id,
        updatedAt: ts,
        updatedBy: actor.id,
      });
      await auditService.log({
        resource: "sale",
        resourceId: created.id,
        action: "create",
        actor,
        summary: `Venta ${created.numeroFactura} registrada por ₡${created.totalCRC}.`,
      });
      return created;
    } catch (err: unknown) {
      if (isDuplicateKeyError(err)) {
        throw new ConflictError("Ya existe una venta con el mismo número de factura para esa fecha. Intente de nuevo.");
      }
      throw err;
    }
  },

  async updateSale(id: string, input: UpdateSaleInput): Promise<Sale> {
    const actor = await requireActor();
    const ts = nowIso();
    const patch: Partial<Pick<Sale, "hora" | "horaReportada" | "totalCRC" | "metodoPago" | "nota" | "updatedAt" | "updatedBy">> = {
      updatedAt: ts,
      updatedBy: actor.id,
    };

    if (input.totalCRC !== undefined) patch.totalCRC = input.totalCRC;
    if (input.metodoPago !== undefined) patch.metodoPago = input.metodoPago;
    if ("hora" in input) {
      const hora = input.hora ?? null;
      patch.hora = hora;
      patch.horaReportada = hora !== null;
    }

    const unsetFields: Array<"nota"> = [];
    if ("nota" in input) {
      if (input.nota === null) {
        unsetFields.push("nota");
      } else if (input.nota !== undefined) {
        patch.nota = input.nota;
      }
    }

    // Condición atómica: solo actualiza si sigue en estado válida (mitiga TOCTOU).
    const updated = await salesRepository.update(id, patch, unsetFields, "valida");
    if (updated) {
      await auditService.log({
        resource: "sale",
        resourceId: updated.id,
        action: "update",
        actor,
        summary: `Venta ${updated.numeroFactura} actualizada.`,
      });
      return updated;
    }

    const existing = await salesRepository.getById(id);
    if (!existing) throw new NotFoundError();
    if (existing.estado !== "valida") {
      throw new ConflictError("Solo se pueden editar ventas en estado válida.");
    }
    // Si existe y está válida pero no coincidió (carrera rara), tratar como conflicto.
    throw new ConflictError("No se pudo actualizar la venta por un cambio concurrente. Intente de nuevo.");
  },

  async voidSale(id: string, reason?: string): Promise<Sale> {
    const actor = await requireActor();
    const ts = nowIso();
    // Condición atómica: solo anula si sigue en estado válida (mitiga TOCTOU).
    const updated = await salesRepository.setStatus(
      id,
      "anulada",
      {
        updatedAt: ts,
        updatedBy: actor.id,
        voidedAt: ts,
        voidedBy: actor.id,
        voidReason: reason,
      },
      "valida",
    );
    if (updated) {
      await auditService.log({
        resource: "sale",
        resourceId: updated.id,
        action: "void",
        actor,
        summary: `Venta ${updated.numeroFactura} anulada.${reason ? ` Motivo: ${reason}` : ""}`,
      });
      return updated;
    }

    const existing = await salesRepository.getById(id);
    if (!existing) throw new NotFoundError();
    if (existing.estado !== "valida") {
      throw new ConflictError("Solo se puede anular una venta en estado válida.");
    }
    throw new ConflictError("No se pudo anular la venta por un cambio concurrente. Intente de nuevo.");
  },

  async markSaleReturned(id: string, reason?: string): Promise<Sale> {
    const actor = await requireActor();
    const ts = nowIso();
    // Condición atómica: solo marca devuelta si sigue en estado válida (mitiga TOCTOU).
    const updated = await salesRepository.setStatus(
      id,
      "devuelta",
      {
        updatedAt: ts,
        updatedBy: actor.id,
        voidedAt: ts,
        voidedBy: actor.id,
        voidReason: reason,
      },
      "valida",
    );
    if (updated) {
      await auditService.log({
        resource: "sale",
        resourceId: updated.id,
        action: "void",
        actor,
        summary: `Venta ${updated.numeroFactura} anulada.${reason ? ` Motivo: ${reason}` : ""}`,
      });
      return updated;
    }

    const existing = await salesRepository.getById(id);
    if (!existing) throw new NotFoundError();
    if (existing.estado !== "valida") {
      throw new ConflictError("Solo se puede marcar como devuelta una venta en estado válida.");
    }
    throw new ConflictError("No se pudo marcar la venta como devuelta por un cambio concurrente. Intente de nuevo.");
  },
};

function isDuplicateKeyError(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;
}

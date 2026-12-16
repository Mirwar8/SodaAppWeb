import { hashPassword } from "@/lib/auth/password";
import { usersRepository } from "@/features/users/repositories/users.repository";
import { menuService } from "@/features/menu/services/menu.service";
import { auditService } from "@/features/audit/services/audit.service";
import type { UserRole } from "@/lib/auth/types";

export type SeedResult = {
  usersCreated: number;
  productsCreated: number;
};

const INITIAL_USERS: Array<{
  username: string;
  name: string;
  role: UserRole;
  envPassKey: string;
}> = [
  { username: "admin", name: "Administrador", role: "admin", envPassKey: "AUTH_ADMIN_PASS" },
  { username: "vendedor", name: "Vendedor", role: "vendedor", envPassKey: "AUTH_SELLER_PASS" },
  { username: "economista", name: "Economista", role: "economista", envPassKey: "AUTH_ECONOMIST_PASS" },
];

export async function ensureDatabaseSeeded(): Promise<SeedResult> {
  const now = new Date().toISOString();
  const defaultPass = process.env.SEED_INITIAL_PASSWORD?.trim() || "Godlove77";

  let usersCreated = 0;
  for (const u of INITIAL_USERS) {
    const pass = process.env[u.envPassKey]?.trim() || defaultPass;
    const res = await usersRepository.upsertSeedUser({
      username: u.username,
      name: u.name,
      role: u.role,
      passwordHash: hashPassword(pass),
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    if (res.created) usersCreated++;
  }

  const productsCreated = await menuService.ensureBaseMenuSeeded();

  if (usersCreated > 0 || productsCreated > 0) {
    await auditService.log({
      resource: "system",
      action: "seed",
      actor: { id: "system:seed", name: "Seed Inicial", role: "system" },
      summary: `Seed inicial ejecutado (${usersCreated} usuarios, ${productsCreated} productos).`,
      metadata: { usersCreated, productsCreated },
    });
  }

  return { usersCreated, productsCreated };
}

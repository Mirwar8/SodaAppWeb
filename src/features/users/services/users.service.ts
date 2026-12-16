import { hashPassword } from "@/lib/auth/password";
import { usersRepository } from "@/features/users/repositories/users.repository";
import type { CreateUserInput, UpdateUserInput, UserAccount } from "@/features/users/types/users.types";
import { ConflictError, NotFoundError } from "@/features/sales/services/sales.service";

export const usersService = {
  async listUsers(): Promise<UserAccount[]> {
    return usersRepository.list();
  },

  async createUser(input: CreateUserInput): Promise<UserAccount> {
    const now = new Date().toISOString();
    try {
      return await usersRepository.create({
        username: input.username.trim().toLowerCase(),
        name: input.name.trim(),
        email: input.email,
        role: input.role,
        passwordHash: hashPassword(input.password),
        active: input.active ?? true,
        createdAt: now,
        updatedAt: now,
      });
    } catch (err: unknown) {
      if (typeof err === "object" && err !== null && (err as { code?: number }).code === 11000) {
        throw new ConflictError("Ya existe un usuario con ese nombre de usuario.");
      }
      throw err;
    }
  },

  async updateUser(id: string, input: UpdateUserInput): Promise<UserAccount> {
    const patch: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    if (input.name !== undefined) patch.name = input.name;
    if (input.role !== undefined) patch.role = input.role;
    if (input.active !== undefined) patch.active = input.active;
    if (input.password !== undefined) patch.passwordHash = hashPassword(input.password);

    let unsetEmail = false;
    if (input.email === null) {
      unsetEmail = true;
    } else if (input.email !== undefined) {
      patch.email = input.email;
    }

    const updated = await usersRepository.update(id, patch, unsetEmail);
    if (!updated) throw new NotFoundError("Usuario no encontrado.");
    return updated;
  },
};

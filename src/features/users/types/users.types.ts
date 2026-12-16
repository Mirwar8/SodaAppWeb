import type { UserRole } from "@/lib/auth/types";

export interface UserAccount {
  id: string;
  username: string;
  name: string;
  email?: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserInput {
  username: string;
  name: string;
  email?: string;
  role: UserRole;
  password: string;
  active?: boolean;
}

export interface UpdateUserInput {
  name?: string;
  email?: string | null;
  role?: UserRole;
  active?: boolean;
  password?: string;
}

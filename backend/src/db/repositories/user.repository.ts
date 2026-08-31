import { v4 as uuidv4 } from 'uuid';
import { queryOne, execute } from '../client';
import type { User } from '../../models/auth.model';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  created_at: string;
  updated_at: string;
}

function rowToUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    name: row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const userRepository = {
  async findByEmail(email: string): Promise<User | null> {
    const row = await queryOne<UserRow>(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
      [email.trim().toLowerCase()],
    );
    return row ? rowToUser(row) : null;
  },

  async findById(id: string): Promise<User | null> {
    const row = await queryOne<UserRow>('SELECT * FROM users WHERE id = $1', [id]);
    return row ? rowToUser(row) : null;
  },

  async create(email: string, passwordHash: string, name: string): Promise<User> {
    const now = new Date().toISOString();
    const user: User = {
      id: uuidv4(),
      email: email.trim().toLowerCase(),
      passwordHash,
      name: name.trim(),
      createdAt: now,
      updatedAt: now,
    };

    await execute(
      `INSERT INTO users (id, email, password_hash, name, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id, user.email, user.passwordHash, user.name, user.createdAt, user.updatedAt],
    );
    return user;
  },
};

import { db } from "../../config/db.js";

export type User = { id: string; email: string; password_hash: string; created_at: Date };

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const result = await db.query<User>("SELECT * FROM users WHERE email = $1", [email]);
  return result.rows[0];
}

export async function createUser(id: string, email: string, passwordHash: string): Promise<User> {
  const result = await db.query<User>(
    "INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3) RETURNING *",
    [id, email, passwordHash],
  );
  return result.rows[0]!;
}

export async function createSession(tokenHash: string, userId: string, expiresAt: Date): Promise<void> {
  await db.query("INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [tokenHash, userId, expiresAt]);
}

export async function findSessionUser(tokenHash: string): Promise<User | undefined> {
  const result = await db.query<User>(
    "SELECT u.* FROM auth_sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()",
    [tokenHash],
  );
  return result.rows[0];
}

export async function deleteSession(tokenHash: string): Promise<void> {
  await db.query("DELETE FROM auth_sessions WHERE token_hash = $1", [tokenHash]);
}

export async function createPasswordReset(tokenHash: string, userId: string, expiresAt: Date): Promise<void> {
  await db.query("DELETE FROM password_resets WHERE user_id = $1", [userId]);
  await db.query("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [tokenHash, userId, expiresAt]);
}

export async function consumePasswordReset(tokenHash: string, passwordHash: string): Promise<boolean> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<{ user_id: string }>(
      "DELETE FROM password_resets WHERE token_hash = $1 AND expires_at > now() RETURNING user_id",
      [tokenHash],
    );
    const userId = result.rows[0]?.user_id;
    if (!userId) {
      await client.query("ROLLBACK");
      return false;
    }
    await client.query("UPDATE users SET password_hash = $1 WHERE id = $2", [passwordHash, userId]);
    await client.query("DELETE FROM auth_sessions WHERE user_id = $1", [userId]);
    await client.query("DELETE FROM password_resets WHERE user_id = $1", [userId]);
    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

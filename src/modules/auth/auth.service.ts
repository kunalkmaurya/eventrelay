import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import nodemailer from "nodemailer";
import { env } from "../../config/env.js";
import * as repository from "./auth.repository.js";

const scrypt = promisify(scryptCallback);
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_MS = 30 * 60 * 1000;

export const publicUser = (user: repository.User) => ({
  id: user.id,
  email: user.email,
  createdAt: user.created_at,
});

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hex] = stored.split(":");
  if (!salt || !hex) return false;
  const expected = Buffer.from(hex, "hex");
  if (expected.length !== 64) return false;
  const actual = (await scrypt(password, salt, 64)) as Buffer;
  return timingSafeEqual(actual, expected);
}

export async function signUp(email: string, password: string) {
  const user = await repository.createUser(randomUUID(), email, await hashPassword(password));
  return { user: publicUser(user), token: await issueSession(user.id) };
}

export async function signIn(email: string, password: string) {
  const user = await repository.findUserByEmail(email);
  if (!user || !(await verifyPassword(password, user.password_hash))) return null;
  return { user: publicUser(user), token: await issueSession(user.id) };
}

async function issueSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await repository.createSession(tokenHash(token), userId, new Date(Date.now() + SESSION_MS));
  return token;
}

export const sessionMaxAge = SESSION_MS;

export async function currentUser(token: string) {
  const user = await repository.findSessionUser(tokenHash(token));
  return user ? publicUser(user) : null;
}

export async function signOut(token: string): Promise<void> {
  await repository.deleteSession(tokenHash(token));
}

export function resetMailConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_FROM && env.APP_URL);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const user = await repository.findUserByEmail(email);
  if (!user) return;
  const token = randomBytes(32).toString("base64url");
  const link = new URL("/reset-password", env.APP_URL);
  link.searchParams.set("token", token);
  await repository.createPasswordReset(tokenHash(token), user.id, new Date(Date.now() + RESET_MS));
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER && env.SMTP_PASSWORD ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
  });
  await transport.sendMail({
    from: env.SMTP_FROM,
    to: email,
    subject: "Reset your EventRelay password",
    text: `Use this link to reset your password. It expires in 30 minutes: ${link.toString()}`,
  });
}

export async function resetPassword(token: string, password: string): Promise<boolean> {
  return repository.consumePasswordReset(tokenHash(token), await hashPassword(password));
}

import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import * as service from "./auth.service.js";
import { forgotPasswordSchema, resetPasswordSchema, signInSchema, signUpSchema } from "./auth.schema.js";

const COOKIE_NAME = "eventrelay_session";

function readToken(req: Request): string | undefined {
  const entry = req.headers.cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE_NAME}=`));
  return entry?.slice(COOKIE_NAME.length + 1);
}

function setCookie(res: Response, token: string): void {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: service.sessionMaxAge,
  });
}

function clearCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

export async function signUp(req: Request, res: Response): Promise<void> {
  const parsed = signUpSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Invalid email or password (minimum 12 characters)" }); return; }
  try {
    const result = await service.signUp(parsed.data.email, parsed.data.password);
    setCookie(res, result.token);
    res.status(201).json({ user: result.user });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      res.status(409).json({ message: "Email already registered" });
      return;
    }
    throw error;
  }
}

export async function signIn(req: Request, res: Response): Promise<void> {
  const parsed = signInSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Invalid email or password" }); return; }
  const result = await service.signIn(parsed.data.email, parsed.data.password);
  if (!result) { res.status(401).json({ message: "Invalid email or password" }); return; }
  setCookie(res, result.token);
  res.json({ user: result.user });
}

export async function me(req: Request, res: Response): Promise<void> {
  const token = readToken(req);
  const user = token ? await service.currentUser(token) : null;
  if (!user) { res.status(401).json({ message: "Not authenticated" }); return; }
  res.json({ user });
}

export async function signOut(req: Request, res: Response): Promise<void> {
  const token = readToken(req);
  if (token) await service.signOut(token);
  clearCookie(res);
  res.status(204).send();
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Invalid email" }); return; }
  if (!service.resetMailConfigured()) { res.status(503).json({ message: "Password reset email is not configured" }); return; }
  await service.requestPasswordReset(parsed.data.email);
  res.json({ message: "If the account exists, a reset link has been sent" });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Invalid token or password (minimum 12 characters)" }); return; }
  const changed = await service.resetPassword(parsed.data.token, parsed.data.password);
  if (!changed) { res.status(400).json({ message: "Invalid or expired reset token" }); return; }
  clearCookie(res);
  res.json({ message: "Password updated" });
}

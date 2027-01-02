import { z } from "zod";

const email = z.email().transform((value) => value.toLowerCase());
const password = z.string().min(12).max(1024);

export const signUpSchema = z.object({ email, password });
export const signInSchema = z.object({ email, password: z.string() });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ token: z.string().min(1), password });

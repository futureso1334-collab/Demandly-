import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });
export const signupSchema = z.object({ email,
  password: z.string().min(10, "Use at least 10 characters.").regex(/[A-Za-z]/, "Include a letter.").regex(/\d/, "Include a number."),
  confirm: z.string(),
}).refine(v => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match." });
export const fieldErrors = (error: z.ZodError) => error.issues.map(i => i.message).join(" ");

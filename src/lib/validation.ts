import { z } from "zod";

// Password must be 8+ chars, with uppercase, lowercase, digit, and special char
export const passwordSchema = z
  .string()
  .min(8, "סיסמה חייבת להכיל לפחות 8 תווים")
  .regex(/[A-Z]/, "סיסמה חייבת להכיל אות גדולה באנגלית")
  .regex(/[a-z]/, "סיסמה חייבת להכיל אות קטנה באנגלית")
  .regex(/[0-9]/, "סיסמה חייבת להכיל מספר")
  .regex(/[^A-Za-z0-9]/, "סיסמה חייבת להכיל תו מיוחד (!@#$...)");

export const usernameSchema = z
  .string()
  .min(3, "שם משתמש חייב להכיל לפחות 3 תווים")
  .max(30, "שם משתמש יכול להכיל עד 30 תווים")
  .regex(/^[a-zA-Z0-9_.]+$/, "שם משתמש יכול להכיל רק אותיות באנגלית, מספרים, נקודה וקו תחתון");

export const phoneSchema = z
  .string()
  .regex(/^[\d\-+() ]{7,20}$/, "מספר טלפון לא תקין")
  .or(z.literal(""));

export const slugSchema = z
  .string()
  .min(2, "כתובת חנות חייבת להכיל לפחות 2 תווים")
  .max(50, "כתובת חנות יכולה להכיל עד 50 תווים")
  .regex(/^[a-zA-Z0-9-]+$/, "כתובת חנות יכולה להכיל רק אותיות באנגלית, מספרים ומקפים");

export const storeNameSchema = z
  .string()
  .min(2, "שם חנות חייב להכיל לפחות 2 תווים")
  .max(100, "שם חנות יכול להכיל עד 100 תווים");

export const addressSchema = z
  .string()
  .min(5, "כתובת חייבת להכיל לפחות 5 תווים")
  .max(500, "כתובת ארוכה מדי");

export const notesSchema = z
  .string()
  .max(1000, "הערות ארוכות מדי")
  .or(z.literal(""));

export const txHashSchema = z
  .string()
  .min(10, "TX Hash חייב להכיל לפחות 10 תווים")
  .max(200, "TX Hash ארוך מדי")
  .regex(/^[a-zA-Z0-9]+$/, "TX Hash לא תקין");

export const displayNameSchema = z
  .string()
  .max(50, "שם תצוגה יכול להכיל עד 50 תווים")
  .or(z.literal(""));

// Sanitize text input (strip potential XSS)
export const sanitizeText = (text: string): string => {
  return text
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
};

// Password strength meter (0-4)
export const getPasswordStrength = (password: string): { score: number; label: string; color: string } => {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  
  score = Math.min(score, 4);
  
  const labels = ["חלשה מאוד", "חלשה", "בינונית", "חזקה", "חזקה מאוד"];
  const colors = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-green-400", "bg-green-600"];
  
  return { score, label: labels[score], color: colors[score] };
};

import { z } from "zod";

export const timeEntrySchema = z.object({
  date: z.string().min(1),
  hours: z.number().positive().max(24),
  note: z.string().max(500).optional().nullable(),
});

export const absenceSchema = z.object({
  type: z.enum(["FERIE", "PERMESSO", "MALATTIA", "ALTRO"]),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  hours: z.number().positive().max(24).optional().nullable(),
  note: z.string().max(500).optional().nullable(),
});

export const absenceStatusSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
});

export const employeeCreateSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["ADMIN", "EMPLOYEE"]).default("EMPLOYEE"),
});

export const employeeUpdateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(["ADMIN", "EMPLOYEE"]).optional(),
  active: z.boolean().optional(),
});

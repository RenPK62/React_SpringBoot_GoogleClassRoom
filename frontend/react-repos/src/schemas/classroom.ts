import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const authResponseSchema = z.object({
  token: z.string(),
  userId: z.number(),
  name: z.string(),
  email: z.string().email(),
});

export const createClassroomSchema = z.object({
  name: z.string().trim().min(1, "Class name is required"),
  section: z.string().trim().optional().default(""),
  subject: z.string().trim().optional().default(""),
  room: z.string().trim().optional().default(""),
});

export const joinClassroomSchema = z.object({
  classCode: z.string().trim().min(4, "Enter a valid class code"),
});

export const classroomCardSchema = z.object({
  id: z.number(),
  name: z.string(),
  section: z.string().nullable().optional(),
  subject: z.string().nullable().optional(),
  room: z.string().nullable().optional(),
  classCode: z.string(),
  teacherName: z.string(),
  role: z.enum(["TEACHING", "ENROLLED"]),
});

export const dashboardResponseSchema = z.object({
  teaching: z.array(classroomCardSchema),
  enrolled: z.array(classroomCardSchema),
});

export type ClassroomCard = z.infer<typeof classroomCardSchema>;
export type DashboardData = z.infer<typeof dashboardResponseSchema>;
import { z } from "zod";

/** Parse or throw a single readable message (first issue). */
export function assertValid<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new Error(first ? `${first.path.join(".")}: ${first.message}` : "Invalid input");
  }
  return result.data;
}

const optionalStr = z.string().trim().optional().or(z.literal("").transform(() => undefined));

// --- People ---
export const playerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  dob: optionalStr,
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).default("MALE"),
  bloodGroup: optionalStr,
  aadhaar: optionalStr,
  address: optionalStr,
  city: optionalStr,
  state: optionalStr,
  pincode: optionalStr,
  fatherName: optionalStr,
  motherName: optionalStr,
  parentPhone: optionalStr,
  parentEmail: optionalStr,
  playingRole: z.enum(["BATSMAN", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"]).default("BATSMAN"),
  battingStyle: z.enum(["RIGHT_HAND", "LEFT_HAND"]).default("RIGHT_HAND"),
  bowlingStyle: z.enum(["FAST", "MEDIUM", "SPIN", "LEG_SPIN", "OFF_SPIN", "NONE"]).default("NONE"),
  category: optionalStr,
  batch: optionalStr,
  jerseyNo: z.coerce.number().int().optional(),
  status: z.enum(["TRIAL", "ACTIVE", "SUSPENDED", "INACTIVE", "GRADUATED", "LEFT"]).default("TRIAL"),
  heightCm: z.coerce.number().optional(),
  weightKg: z.coerce.number().optional(),
  fitnessScore: z.coerce.number().int().min(0).max(100).default(0),
  photoUrl: optionalStr,
});

export const coachSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Valid email required"),
  phone: optionalStr,
  qualification: optionalStr,
  specialization: optionalStr,
  certifications: optionalStr,
  experienceYears: z.coerce.number().int().min(0).optional(),
  bio: optionalStr,
  photoUrl: optionalStr,
});

export const parentSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Valid email required"),
  phone: optionalStr,
  occupation: optionalStr,
  address: optionalStr,
});

export const registerParentSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  phone: z.string().trim().min(7, "Valid mobile number required"),
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const evaluationSchema = z.object({
  kind: z.enum(["TECHNICAL", "FITNESS", "FEEDBACK"]).default("TECHNICAL"),
  battingRating: z.coerce.number().int().min(0).max(10).optional(),
  bowlingRating: z.coerce.number().int().min(0).max(10).optional(),
  fieldingRating: z.coerce.number().int().min(0).max(10).optional(),
  fitnessRating: z.coerce.number().int().min(0).max(10).optional(),
  notes: z.string().trim().min(1, "Notes are required"),
  visibleToParent: z.coerce.boolean().default(true),
});

export const leadSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  phone: z.string().trim().min(7, "Valid phone required"),
  email: optionalStr,
  interestedProgram: optionalStr,
  message: optionalStr,
});

export const employeeSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Valid email required"),
  phone: optionalStr,
  designation: z.string().trim().min(1, "Designation is required"),
  department: optionalStr,
  salary: z.coerce.number().min(0).default(0),
});

export const teamSchema = z.object({
  name: z.string().trim().min(1, "Team name is required"),
  ageGroup: optionalStr,
  coachId: optionalStr,
});

// --- Fees ---
export const packageSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  description: optionalStr,
  price: z.coerce.number().min(0),
  billingCycle: z.enum(["DAILY", "MONTHLY", "QUARTERLY", "HALF_YEARLY", "ANNUAL", "CUSTOM"]).default("MONTHLY"),
  durationDays: z.coerce.number().int().min(1).default(30),
  isActive: z.coerce.boolean().default(true),
});

// --- Events ---
export const eventSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: optionalStr,
  type: z.enum(["TOURNAMENT", "CAMP", "TRIAL", "WORKSHOP", "TALENT_HUNT", "BOWLER_HUNT", "OTHER"]).default("CAMP"),
  startDate: z.string().trim().min(1, "Start date is required"),
  endDate: optionalStr,
  venue: optionalStr,
  capacity: z.coerce.number().int().optional(),
  fee: z.coerce.number().min(0).default(0),
  status: z.enum(["UPCOMING", "OPEN", "CLOSED", "COMPLETED", "CANCELLED"]).default("UPCOMING"),
});

export const eventRegistrationSchema = z.object({
  eventId: z.string().min(1),
  name: z.string().trim().min(1, "Name is required"),
  phone: z.string().trim().min(7, "Valid phone required"),
  email: optionalStr,
  age: z.coerce.number().int().optional(),
  message: optionalStr,
});

export const inquirySchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  phone: z.string().trim().min(7, "Valid phone required"),
  email: optionalStr,
  subject: optionalStr,
  message: z.string().trim().min(1, "Message is required"),
});

// --- CMS / News / Announcements ---
export const newsSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  type: z.enum(["NEWS", "BLOG"]).default("NEWS"),
  excerpt: optionalStr,
  body: optionalStr,
  category: optionalStr,
  coverUrl: optionalStr,
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  seoTitle: optionalStr,
  seoDescription: optionalStr,
  keywords: optionalStr,
  ogImageUrl: optionalStr,
});

export const announcementSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  body: z.string().trim().min(1, "Body is required"),
  audience: z.enum(["ALL", "PLAYERS", "PARENTS", "COACHES", "EMPLOYEES"]).default("ALL"),
  pinned: z.coerce.boolean().default(false),
});

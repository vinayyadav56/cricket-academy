// Human-readable labels + option lists for Prisma enums, used across forms & tables.

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  COACH: "Coach",
  PARENT: "Parent",
  PLAYER: "Player",
  EMPLOYEE: "Employee",
};

export const PLAYER_STATUS_LABELS: Record<string, string> = {
  TRIAL: "Trial",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  INACTIVE: "Inactive",
  GRADUATED: "Graduated",
  LEFT: "Left Academy",
};

export const PLAYING_ROLES = ["BATSMAN", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"] as const;
export const PLAYING_ROLE_LABELS: Record<string, string> = {
  BATSMAN: "Batsman",
  BOWLER: "Bowler",
  ALL_ROUNDER: "All Rounder",
  WICKET_KEEPER: "Wicket Keeper",
};

export const BATTING_STYLES = ["RIGHT_HAND", "LEFT_HAND"] as const;
export const BATTING_STYLE_LABELS: Record<string, string> = {
  RIGHT_HAND: "Right Hand",
  LEFT_HAND: "Left Hand",
};

export const BOWLING_STYLES = ["FAST", "MEDIUM", "SPIN", "LEG_SPIN", "OFF_SPIN", "NONE"] as const;
export const BOWLING_STYLE_LABELS: Record<string, string> = {
  FAST: "Fast",
  MEDIUM: "Medium",
  SPIN: "Spin",
  LEG_SPIN: "Leg Spin",
  OFF_SPIN: "Off Spin",
  NONE: "—",
};

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;

export const AGE_CATEGORIES = ["U10", "U12", "U14", "U16", "U19", "SENIOR"] as const;

export const MATCH_TYPES = ["PRACTICE", "LEAGUE", "TOURNAMENT"] as const;
export const MATCH_TYPE_LABELS: Record<string, string> = {
  PRACTICE: "Practice Match",
  LEAGUE: "League Match",
  TOURNAMENT: "Tournament Match",
};

export const MATCH_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Scheduled",
  LIVE: "Live",
  INNINGS_BREAK: "Innings Break",
  COMPLETED: "Completed",
  ABANDONED: "Abandoned",
};

export const ATTENDANCE_STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const;
export const ATTENDANCE_STATUS_LABELS: Record<string, string> = {
  PRESENT: "Present",
  ABSENT: "Absent",
  LATE: "Late",
  EXCUSED: "Excused",
};

export const BILLING_CYCLES = ["DAILY", "MONTHLY", "QUARTERLY", "HALF_YEARLY", "ANNUAL", "CUSTOM"] as const;
export const BILLING_CYCLE_LABELS: Record<string, string> = {
  DAILY: "Daily",
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  HALF_YEARLY: "6 Months",
  ANNUAL: "Annual",
  CUSTOM: "Custom",
};

export const INVOICE_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  PENDING: "Pending",
  PARTIAL: "Partial",
  PAID: "Paid",
  OVERDUE: "Overdue",
  CANCELLED: "Cancelled",
};

export const PAYMENT_METHODS = ["MOCK", "CASH", "UPI", "CARD", "BANK_TRANSFER", "RAZORPAY"] as const;
export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  MOCK: "Online (Mock)",
  CASH: "Cash",
  UPI: "UPI",
  CARD: "Card",
  BANK_TRANSFER: "Bank Transfer",
  RAZORPAY: "Razorpay",
};

export const EVENT_TYPES = ["TOURNAMENT", "CAMP", "TRIAL", "WORKSHOP", "TALENT_HUNT", "BOWLER_HUNT", "OTHER"] as const;
export const EVENT_TYPE_LABELS: Record<string, string> = {
  TOURNAMENT: "Tournament",
  CAMP: "Summer Camp",
  TRIAL: "Selection Camp",
  WORKSHOP: "Workshop",
  TALENT_HUNT: "Talent Hunt",
  BOWLER_HUNT: "Bowler Hunt",
  OTHER: "Other",
};

export const EVENT_STATUS_LABELS: Record<string, string> = {
  UPCOMING: "Upcoming",
  OPEN: "Registration Open",
  CLOSED: "Registration Closed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const CONTENT_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

export const AWARD_LABELS: Record<string, string> = {
  PLAYER_OF_MONTH: "Player of the Month",
  BEST_BATSMAN: "Best Batsman",
  BEST_BOWLER: "Best Bowler",
  BEST_ALL_ROUNDER: "Best All Rounder",
  BEST_FIELDER: "Best Fielder",
  MOST_IMPROVED: "Most Improved Player",
  BEST_ATTENDANCE: "Best Attendance",
};

export const RANK_CATEGORY_LABELS: Record<string, string> = {
  OVERALL: "Overall",
  BATTING: "Batting",
  BOWLING: "Bowling",
  FIELDING: "Fielding",
  FITNESS: "Fitness",
};

export function label(map: Record<string, string>, key?: string | null): string {
  if (!key) return "—";
  return map[key] ?? key;
}

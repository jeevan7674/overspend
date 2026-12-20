import { z } from "zod";
import { workloadSchema } from "@/lib/schema/workload";

export const LEAD_KINDS = ["report_link", "meterline_cta", "price_drop_alert"] as const;
export type LeadKind = (typeof LEAD_KINDS)[number];

export const createReportRequestSchema = workloadSchema;

export const leadRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  company: z.string().trim().max(120).optional().default(""),
  kind: z.enum(LEAD_KINDS),
  lines: workloadSchema.shape.lines,
});

export type LeadRequest = z.infer<typeof leadRequestSchema>;

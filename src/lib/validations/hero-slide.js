import { z } from "zod";

export const heroSlideSchema = z.object({
  title: z.string().trim().min(2, "Title is too short"),
  subtitle: z.string().optional().nullable().default(""),
  badgeText: z.string().optional().nullable().default(""),
  image: z.string().min(1, "Image is required"),
  mobileImage: z.string().optional().nullable().default(""),
  link: z.string().optional().nullable().default("/shop"),
  fitMode: z.enum(["natural", "cover", "contain"]).optional().default("natural"),
  imagePosition: z.enum(["center", "top", "bottom"]).optional().default("center"),
  textAlign: z.enum(["center", "left", "right"]).optional().default("center"),
  showOverlay: z.boolean().optional().default(true),
  ctaText: z.string().optional().nullable().default("Shop Now"),
  order: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

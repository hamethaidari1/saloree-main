import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import { safeFooterUrl } from "@/services/site";

export type PromoPopupSettings = {
  id: true;
  is_active: boolean;
  badge_text: string;
  title: string;
  subtitle: string;
  image_url: string | null;
  cta_text: string;
  cta_link: string;
  delay_seconds: number;
};

export const PROMO_POPUP_DEFAULTS: PromoPopupSettings = {
  id: true,
  is_active: true,
  badge_text: "WELCOME TO SALOREE",
  title: "Exclusive Deals & Free Shipping on Your First Order!",
  subtitle: "Discover daily flash deals and shop with confidence from verified sellers on Saloree.",
  image_url: null,
  cta_text: "Explore Deals",
  cta_link: "/",
  delay_seconds: 2,
};

const optionalHttpsImage = z.preprocess(
  (v) => (typeof v === "string" && !v.trim() ? null : v),
  z
    .string()
    .trim()
    .url()
    .refine((v) => v.startsWith("https://"), "Use an HTTPS image URL.")
    .nullable(),
);

export const promoPopupSchema = z.object({
  is_active: z.boolean(),
  badge_text: z.string().trim().min(1, "Badge text is required.").max(80),
  title: z.string().trim().min(1, "Title is required.").max(180),
  subtitle: z.string().trim().min(1, "Subtitle is required.").max(300),
  image_url: optionalHttpsImage,
  cta_text: z.string().trim().min(1, "Button text is required.").max(40),
  cta_link: z
    .string()
    .trim()
    .min(1, "Destination is required.")
    .refine((v) => !!safeFooterUrl(v), "Use a site path (such as /deals) or an HTTPS URL."),
  delay_seconds: z.coerce.number().int().min(0).max(60),
});

export type PromoPopupInput = z.output<typeof promoPopupSchema>;

const columns =
  "id, is_active, badge_text, title, subtitle, image_url, cta_text, cta_link, delay_seconds";

export const promoPopupKeys = {
  public: ["promo-popup", "public"] as const,
  admin: ["admin", "promo-popup"] as const,
};

export const promoPopupService = {
  /** Public RLS exposes the row only while active; a hidden row becomes null. */
  getPublic: async (): Promise<PromoPopupSettings | null> => {
    const { data, error } = await supabase
      .from("promo_popup_settings")
      .select(columns)
      .eq("id", true)
      .maybeSingle();
    if (error) throw error;
    return (data as PromoPopupSettings | null) ?? null;
  },

  /** The /admin route is role-guarded; RLS independently enforces admin writes. */
  getAdmin: async (): Promise<PromoPopupSettings> => {
    const { data, error } = await supabase
      .from("promo_popup_settings")
      .select(columns)
      .eq("id", true)
      .maybeSingle();
    if (error) throw error;
    if (!data)
      throw new Error(
        "The promo_popup_settings row is missing. Apply the provided SQL, then reload.",
      );
    return data as PromoPopupSettings;
  },

  save: async (input: unknown): Promise<void> => {
    const values = promoPopupSchema.parse(input);
    const { error } = await supabase
      .from("promo_popup_settings")
      .upsert({ id: true, ...values }, { onConflict: "id" });
    if (error) throw error;
  },
};

export const publicPromoPopupQuery = queryOptions({
  queryKey: promoPopupKeys.public,
  queryFn: promoPopupService.getPublic,
  staleTime: 60_000,
  retry: false,
});

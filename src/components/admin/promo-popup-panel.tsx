import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { marketplaceService } from "@/services/marketplace";
import { friendlyError } from "@/services/errors";
import { Textarea } from "@/components/ui/textarea";
import {
  PROMO_POPUP_DEFAULTS,
  promoPopupKeys,
  promoPopupSchema,
  promoPopupService,
  type PromoPopupInput,
  type PromoPopupSettings,
} from "@/services/promo-popup";
import { safeFooterUrl } from "@/services/site";
import { toast } from "sonner";

export function PromoPopupPanel() {
  const settings = useQuery({
    queryKey: promoPopupKeys.admin,
    queryFn: promoPopupService.getAdmin,
    retry: false,
  });

  if (settings.isPending)
    return (
      <div className="seller-skeleton" aria-busy="true" aria-label="Loading popup settings">
        <div />
      </div>
    );

  if (settings.isError)
    return (
      <section className="seller-card" aria-labelledby="promo-popup-admin-heading">
        <h2 id="promo-popup-admin-heading" className="text-lg font-semibold">
          Promo popup
        </h2>
        <div role="alert" className="seller-empty mt-4">
          <h3>Popup settings could not be loaded.</h3>
          <p>
            {friendlyError(settings.error, {
              PGRST205:
                "The promo_popup_settings table is missing. Apply the provided SQL in Lovable/Supabase, then reload.",
            })}
          </p>
          <Button variant="outline" size="sm" onClick={() => settings.refetch()}>
            Try again
          </Button>
        </div>
      </section>
    );

  return <PromoPopupForm key={settings.dataUpdatedAt} settings={settings.data} />;
}

function PromoPopupForm({ settings }: { settings: PromoPopupSettings }) {
  const [values, setValues] = useState<PromoPopupInput>(() => ({
    is_active: settings.is_active,
    badge_text: settings.badge_text,
    title: settings.title,
    subtitle: settings.subtitle,
    image_url: settings.image_url,
    cta_text: settings.cta_text,
    cta_link: settings.cta_link,
    delay_seconds: settings.delay_seconds,
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();
  const save = useAdminAction((v: PromoPopupInput) => promoPopupService.save(v), {
    success: () => "Promo popup settings saved",
  });

  const set = <K extends keyof PromoPopupInput>(key: K, value: PromoPopupInput[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const imageUrl = await marketplaceService.uploadContentImage(file);
      set("image_url", imageUrl);
      toast.success("Popup image uploaded");
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setUploading(false);
    }
  };

  const imageUrl = values.image_url?.trim() || null;
  const validLink = safeFooterUrl(values.cta_link) ?? "/";

  return (
    <section className="seller-card" aria-labelledby="promo-popup-admin-heading">
      <h2 id="promo-popup-admin-heading" className="text-lg font-semibold">
        Promo popup
      </h2>
      <p className="seller-hint mb-6">
        Manage the welcome offer shown to visitors. Changes apply to future popup views.
      </p>

      <form
        className="seller-form staff-form"
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          const parsed = promoPopupSchema.safeParse(values);
          if (!parsed.success) {
            const fieldErrors = parsed.error.flatten().fieldErrors as Record<
              string,
              string[] | undefined
            >;
            setErrors(
              Object.fromEntries(
                Object.entries(fieldErrors).map(([key, messages]) => [key, messages?.[0] ?? ""]),
              ),
            );
            return;
          }
          setErrors({});
          try {
            await save.mutateAsync(parsed.data);
            await queryClient.invalidateQueries({ queryKey: promoPopupKeys.public });
          } catch {
            // useAdminAction reports the failure through the standard toast.
          }
        }}
      >
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border p-4">
          <div>
            <Label htmlFor="promo-popup-active" className="font-semibold">
              Enable popup
            </Label>
            <p className="seller-hint mt-1">When disabled, visitors will not see the popup.</p>
          </div>
          <Switch
            id="promo-popup-active"
            checked={values.is_active}
            onCheckedChange={(checked) => set("is_active", checked)}
          />
        </div>

        <div className="seller-field">
          <Label htmlFor="promo-popup-image">Top banner image</Label>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              id="promo-popup-image"
              type="url"
              placeholder="https://example.com/banner.jpg"
              value={values.image_url ?? ""}
              aria-invalid={!!errors.image_url}
              onChange={(event) => set("image_url", event.target.value || null)}
            />
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-input px-3 text-sm font-medium hover:bg-accent">
              <ImagePlus className="h-4 w-4" />
              {uploading ? "Uploading…" : "Upload image"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={uploading}
                onChange={(event) => {
                  void upload(event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            {imageUrl && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => set("image_url", null)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Remove image
              </Button>
            )}
          </div>
          {errors.image_url && <p className="seller-error">{errors.image_url}</p>}
          <p className="seller-hint">
            Upload a JPG, PNG or WebP image (up to 5 MB), or paste an HTTPS image URL. Empty uses
            the orange gift header.
          </p>
          {imageUrl && (
            <img
              src={imageUrl}
              alt="Popup banner preview"
              className="mt-3 max-h-52 w-full rounded-xl border border-border object-cover"
            />
          )}
        </div>

        <div className="seller-field">
          <Label htmlFor="promo-popup-badge">Badge</Label>
          <Input
            id="promo-popup-badge"
            value={values.badge_text}
            aria-invalid={!!errors.badge_text}
            onChange={(event) => set("badge_text", event.target.value)}
          />
          {errors.badge_text && <p className="seller-error">{errors.badge_text}</p>}
        </div>
        <div className="seller-field">
          <Label htmlFor="promo-popup-title">Title</Label>
          <Input
            id="promo-popup-title"
            value={values.title}
            aria-invalid={!!errors.title}
            onChange={(event) => set("title", event.target.value)}
          />
          {errors.title && <p className="seller-error">{errors.title}</p>}
        </div>
        <div className="seller-field">
          <Label htmlFor="promo-popup-subtitle">Subtitle</Label>
          <Textarea
            id="promo-popup-subtitle"
            rows={3}
            value={values.subtitle}
            aria-invalid={!!errors.subtitle}
            onChange={(event) => set("subtitle", event.target.value)}
          />
          {errors.subtitle && <p className="seller-error">{errors.subtitle}</p>}
        </div>
        <div className="seller-form-row">
          <div className="seller-field">
            <Label htmlFor="promo-popup-cta-text">CTA button text</Label>
            <Input
              id="promo-popup-cta-text"
              value={values.cta_text}
              aria-invalid={!!errors.cta_text}
              onChange={(event) => set("cta_text", event.target.value)}
            />
            {errors.cta_text && <p className="seller-error">{errors.cta_text}</p>}
          </div>
          <div className="seller-field">
            <Label htmlFor="promo-popup-cta-link">CTA destination URL</Label>
            <Input
              id="promo-popup-cta-link"
              value={values.cta_link}
              aria-invalid={!!errors.cta_link}
              onChange={(event) => set("cta_link", event.target.value)}
            />
            {errors.cta_link && <p className="seller-error">{errors.cta_link}</p>}
          </div>
          <div className="seller-field">
            <Label htmlFor="promo-popup-delay">Delay (seconds)</Label>
            <Input
              id="promo-popup-delay"
              type="number"
              min="0"
              max="60"
              step="1"
              value={values.delay_seconds}
              aria-invalid={!!errors.delay_seconds}
              onChange={(event) => set("delay_seconds", Number(event.target.value))}
            />
            {errors.delay_seconds && <p className="seller-error">{errors.delay_seconds}</p>}
          </div>
        </div>

        <div className="seller-field">
          <Label>Live preview</Label>
          <div className="mx-auto w-full max-w-sm overflow-hidden rounded-3xl border border-border bg-white text-center shadow-lg">
            {imageUrl ? (
              <div className="relative h-36">
                <img src={imageUrl} alt="" className="h-full w-full object-cover" />
                <span className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-full bg-black/55 px-3 py-1 text-[10px] font-bold tracking-widest text-white">
                  {values.badge_text || PROMO_POPUP_DEFAULTS.badge_text}
                </span>
              </div>
            ) : (
              <div className="bg-gradient-to-r from-[#fb7701] to-[#ff9a3c] px-4 py-7 text-white">
                <span className="rounded-full border border-white/40 bg-white/20 px-3 py-1 text-[10px] font-bold tracking-widest">
                  {values.badge_text || PROMO_POPUP_DEFAULTS.badge_text}
                </span>
                <Gift className="mx-auto mt-3 h-8 w-8" aria-hidden="true" />
              </div>
            )}
            <div className="p-5">
              <h3 className="text-xl font-extrabold leading-tight text-gray-900">
                {values.title || PROMO_POPUP_DEFAULTS.title}
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                {values.subtitle || PROMO_POPUP_DEFAULTS.subtitle}
              </p>
              <a
                href={validLink}
                className="mt-4 flex w-full justify-center rounded-full bg-[#fb7701] py-3 text-sm font-bold text-white"
              >
                {values.cta_text || PROMO_POPUP_DEFAULTS.cta_text}
              </a>
            </div>
          </div>
        </div>

        <div>
          <Button type="submit" disabled={save.isPending || uploading}>
            {save.isPending ? "Saving…" : "Save popup settings"}
          </Button>
        </div>
      </form>
    </section>
  );
}

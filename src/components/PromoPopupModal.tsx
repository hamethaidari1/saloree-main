import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Gift, X } from "lucide-react";
import { publicPromoPopupQuery } from "@/services/promo-popup";
import { safeFooterUrl } from "@/services/site";

const SESSION_KEY = "saloree_promo_popup_seen";

export function PromoPopupModal() {
  const [open, setOpen] = useState(false);
  const settingsQuery = useQuery(publicPromoPopupQuery);
  const settings = settingsQuery.data;

  useEffect(() => {
    if (settingsQuery.isError || !settings?.is_active) return;
    try {
      if (window.sessionStorage.getItem(SESSION_KEY)) return;
    } catch {
      // Keep the welcome offer available if session storage is disabled.
    }

    const timer = window.setTimeout(() => {
      setOpen(true);
      try {
        window.sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        // The in-memory state still limits this to one opening per page visit.
      }
    }, settings.delay_seconds * 1000);

    return () => window.clearTimeout(timer);
  }, [settings?.delay_seconds, settings?.is_active, settingsQuery.isError]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  if (!open || settingsQuery.isError || !settings?.is_active) return null;
  const ctaLink = safeFooterUrl(settings.cta_link) ?? "/";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in duration-300"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-popup-title"
        className="relative w-[92%] max-w-md overflow-hidden rounded-3xl bg-white text-center shadow-2xl animate-in fade-in zoom-in-95 duration-300"
      >
        {settings.image_url ? (
          <div className="relative h-36 bg-gray-100 sm:h-44">
            <img src={settings.image_url} alt="" className="h-full w-full object-cover" />
            <span className="absolute bottom-3 left-3 inline-flex max-w-[calc(100%-1.5rem)] rounded-full bg-black/55 px-3 py-1 text-[10px] font-bold tracking-[0.16em] text-white">
              {settings.badge_text}
            </span>
            <button
              type="button"
              aria-label="Close popup"
              onClick={() => setOpen(false)}
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white transition hover:bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="relative bg-gradient-to-r from-[#fb7701] to-[#ff9a3c] px-6 pb-10 pt-9 text-white sm:px-8">
            <button
              type="button"
              aria-label="Close popup"
              onClick={() => setOpen(false)}
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="inline-flex rounded-full border border-white/40 bg-white/20 px-3 py-1 text-[10px] font-bold tracking-[0.16em]">
              {settings.badge_text}
            </span>
            <Gift aria-hidden="true" className="mx-auto mt-5 h-12 w-12" strokeWidth={1.5} />
          </div>
        )}

        <div className="px-6 pb-7 pt-6 sm:px-8 sm:pb-8">
          <h2
            id="promo-popup-title"
            className="text-2xl font-extrabold leading-tight text-gray-900"
          >
            {settings.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-600">{settings.subtitle}</p>
          <a
            href={ctaLink}
            onClick={() => setOpen(false)}
            className="mt-6 flex w-full items-center justify-center rounded-full bg-[#fb7701] py-3 text-sm font-bold text-white transition hover:bg-[#e06900] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fb7701] focus-visible:ring-offset-2"
          >
            {settings.cta_text}
          </a>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-3 text-xs text-gray-400 transition hover:text-gray-600 focus-visible:outline-none focus-visible:underline"
          >
            Maybe later
          </button>
        </div>
      </section>
    </div>
  );
}

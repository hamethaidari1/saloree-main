import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "saloree_cookie_consent";
const OPEN_EVENT = "saloree:open-cookie-settings";

export type CookieConsent = {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
};

/** Reopen the consent panel from a footer link or another settings control. */
export function openCookieSettings() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(OPEN_EVENT));
}

function hasSavedConsent(): boolean {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return false;
    const value: unknown = JSON.parse(stored);
    return !!value && typeof value === "object" &&
      typeof (value as CookieConsent).analytics === "boolean" &&
      typeof (value as CookieConsent).marketing === "boolean";
  } catch {
    return false;
  }
}

function Toggle({ checked, onChange, label, disabled = false }: {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fb7701] focus-visible:ring-offset-2 disabled:cursor-not-allowed ${checked ? "bg-[#fb7701]" : "bg-gray-300"}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );
}

export function CookieConsentModal() {
  const [visible, setVisible] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    setVisible(!hasSavedConsent());
    const reopen = () => {
      setCustomizing(false);
      setVisible(true);
    };
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  const save = useCallback((next: { analytics: boolean; marketing: boolean }) => {
    const consent: CookieConsent = {
      necessary: true,
      ...next,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch {
      // Consent controls remain usable when browser storage is unavailable.
    }
    setAnalytics(next.analytics);
    setMarketing(next.marketing);
    setVisible(false);
  }, []);

  if (!visible) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/40" aria-hidden="true" />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-consent-title"
        className="fixed bottom-4 left-4 z-[51] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[480px] overflow-y-auto rounded-2xl border border-gray-100 bg-white p-5 text-gray-900 shadow-2xl sm:p-6"
      >
        <h2 id="cookie-consent-title" className="text-lg font-bold text-gray-900">
          Privacy &amp; cookie setting
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-gray-600">
          Saloree uses cookies and similar technologies to keep the site secure, improve browsing
          performance, and personalize content and offers. Read our{" "}
          <a href="/cookies-policy" className="underline underline-offset-2 hover:text-gray-900">
            Cookies Policy
          </a>{" "}
          to learn more or change your choice at any time.
        </p>

        {customizing && (
          <div className="mt-4 space-y-3 border-t border-gray-100 pt-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold">Strictly Necessary Cookies</p>
                <p className="mt-0.5 text-[11px] text-gray-500">Always active</p>
              </div>
              <Toggle label="Strictly Necessary Cookies (always active)" checked disabled />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold">Analytics &amp; Performance Cookies</p>
                <p className="mt-0.5 text-[11px] text-gray-500">Help us understand site usage</p>
              </div>
              <Toggle label="Analytics and Performance Cookies" checked={analytics} onChange={setAnalytics} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold">Marketing &amp; Personalization Cookies</p>
                <p className="mt-0.5 text-[11px] text-gray-500">Personalize content and offers</p>
              </div>
              <Toggle label="Marketing and Personalization Cookies" checked={marketing} onChange={setMarketing} />
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          {customizing ? (
            <button
              type="button"
              onClick={() => save({ analytics, marketing })}
              className="rounded-full bg-[#fb7701] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#e06900] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fb7701] focus-visible:ring-offset-2"
            >
              Save Preferences
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setCustomizing(true)}
                className="text-xs font-medium text-gray-700 underline underline-offset-2 hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fb7701]"
              >
                Customise Cookies
              </button>
              <button
                type="button"
                onClick={() => save({ analytics: false, marketing: false })}
                className="rounded-full bg-[#fb7701] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#e06900] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fb7701] focus-visible:ring-offset-2"
              >
                Reject All
              </button>
              <button
                type="button"
                onClick={() => save({ analytics: true, marketing: true })}
                className="rounded-full bg-[#fb7701] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#e06900] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fb7701] focus-visible:ring-offset-2"
              >
                Accept All
              </button>
            </>
          )}
        </div>
      </section>
    </>
  );
}

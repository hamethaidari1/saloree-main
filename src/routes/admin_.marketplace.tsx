import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CatalogSkeleton } from "@/components/marketplace/shared";
import { CategoriesPanel } from "@/components/admin/categories-panel";
import { ContentPanel } from "@/components/staff/content-panel";
import { NoAccess, StaffShell } from "@/components/staff/staff-shell";
import { FeedbackPanel } from "@/components/staff/feedback-panel";
import { requirePanel } from "@/lib/auth";

const TABS = [
  ["feedback", "Feedback"],
  ["categories", "Categories"],
  ["hero-slides", "Hero slides"],
] as const;
type Tab = (typeof TABS)[number][0];
const isTab = (v: unknown): v is Tab => TABS.some(([t]) => t === v);

// `admin_` = not nested inside /admin (which is admin-only); same URL prefix.
export const Route = createFileRoute("/admin_/marketplace")({
  ssr: false,
  // content_admin or admin. Signed out → /login; others → "You don't have access".
  beforeLoad: requirePanel("marketplace"),
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } =>
    isTab(s["tab"]) ? { tab: s["tab"] } : {},
  head: () => ({
    meta: [{ title: "Marketplace — Saloree" }, { name: "robots", content: "noindex" }],
  }),
  pendingComponent: CatalogSkeleton,
  component: MarketplacePage,
});

function MarketplacePage() {
  const { user, roles, allowed } = Route.useRouteContext();
  const { tab = "overview" } = Route.useSearch();
  const navigate = useNavigate({ from: "/admin/marketplace" });
  const visibleTab = TABS.some(([value]) => value === tab) ? tab : "feedback";
  useEffect(() => {
    if (allowed && visibleTab !== tab) {
      void navigate({ search: { tab: visibleTab }, replace: true });
    }
  }, [allowed, navigate, tab, visibleTab]);
  if (!allowed) return <NoAccess panel="marketplace" roles={roles} />;
  return (
    <StaffShell
      panel="marketplace"
      email={user.email ?? ""}
      roles={roles}
      description="Feedback, categories and home page hero slides."
    >
      <Tabs
        value={visibleTab}
        onValueChange={(v) => isTab(v) && navigate({ search: { tab: v }, replace: true })}
        className="mt-8"
      >
        <TabsList className="admin-tabs">
          {TABS.map(([value, label]) => (
            <TabsTrigger key={value} value={value}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="feedback" className="mt-6">
          <FeedbackPanel />
        </TabsContent>
        <TabsContent value="categories" className="mt-6">
          <CategoriesPanel />
        </TabsContent>
        <TabsContent value="hero-slides" className="mt-6">
          <ContentPanel table="hero_slides" />
        </TabsContent>
      </Tabs>
    </StaffShell>
  );
}

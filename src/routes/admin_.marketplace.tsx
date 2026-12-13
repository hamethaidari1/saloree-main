import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CatalogSkeleton } from "@/components/marketplace/shared";
import { CategoriesPanel } from "@/components/admin/categories-panel";
import { ProductsPanel } from "@/components/admin/products-panel";
import { StoresPanel } from "@/components/admin/stores-panel";
import { ContentPanel } from "@/components/staff/content-panel";
import {
  MarketplaceOverview,
  SellersPanel,
  SiteTextsPanel,
} from "@/components/staff/marketplace-panels";
import { NoAccess, StaffShell } from "@/components/staff/staff-shell";
import { SellerApplicationsPanel } from "@/components/staff/seller-applications";
import { FeedbackPanel } from "@/components/staff/feedback-panel";
import { StaffMessagesTabLabel, StaffSupportPanel } from "@/components/staff/staff-support";
import { VisitorsPanel } from "@/components/staff/visitors-panel";
import { requirePanel } from "@/lib/auth";

const TABS = [
  ["overview", "Overview"],
  ["visitors", "Visitors"],
  ["stores", "Stores"],
  ["applications", "Seller applications"],
  ["feedback", "Feedback"],
  ["messages", "Messages"],
  ["products", "Products"],
  ["categories", "Categories"],
  ["hero-slides", "Hero slides"],
  ["homepage", "Homepage"],
  ["texts", "Site texts"],
  ["sellers", "Sellers"],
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
  const isAdmin = roles.includes("admin");
  const visibleTabs = isAdmin
    ? TABS
    : TABS.filter(([value]) => ["feedback", "categories", "hero-slides"].includes(value));
  const visibleTab = visibleTabs.some(([value]) => value === tab) ? tab : "feedback";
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
      description={
        isAdmin
          ? "Sellers, stores, products, categories and home page content."
          : "Feedback, categories and home page hero slides."
      }
    >
      <Tabs
        value={visibleTab}
        onValueChange={(v) => isTab(v) && navigate({ search: { tab: v }, replace: true })}
        className="mt-8"
      >
        <TabsList className="admin-tabs">
          {visibleTabs.map(([value, label]) => (
            <TabsTrigger key={value} value={value}>
              {value === "messages" ? <StaffMessagesTabLabel /> : label}
            </TabsTrigger>
          ))}
        </TabsList>
        {isAdmin && <TabsContent value="overview" className="mt-6">
          <MarketplaceOverview />
        </TabsContent>}
        {isAdmin && <TabsContent value="visitors" className="mt-6">
          {/* admin and content_admin (this panel's roles); the database checks the same. */}
          <VisitorsPanel />
        </TabsContent>}
        {isAdmin && <TabsContent value="stores" className="mt-6">
          {/* The database refuses status changes on your own store unless you're an admin. */}
          <StoresPanel myUserId={user.id} canChangeOwn={isAdmin} canSetLimit={isAdmin} />
        </TabsContent>}
        {isAdmin && <TabsContent value="applications" className="mt-6">
          {/* admin and content_admin review; the database refuses your own profile unless admin. */}
          <SellerApplicationsPanel canReview canSetLimit={isAdmin} />
        </TabsContent>}
        {isAdmin && <TabsContent value="messages" className="mt-6">
          <StaffSupportPanel panel="marketplace" />
        </TabsContent>}
        <TabsContent value="feedback" className="mt-6">
          <FeedbackPanel />
        </TabsContent>
        {isAdmin && <TabsContent value="products" className="mt-6">
          <ProductsPanel canDelete={isAdmin} />
        </TabsContent>}
        <TabsContent value="categories" className="mt-6">
          <CategoriesPanel />
        </TabsContent>
        <TabsContent value="hero-slides" className="mt-6">
          <ContentPanel table="hero_slides" />
        </TabsContent>
        {isAdmin && <TabsContent value="homepage" className="mt-6 grid gap-10">
          <ContentPanel table="homepage_sections" />
          <ContentPanel table="promo_banners" />
          <ContentPanel table="footer_links" />
        </TabsContent>}
        {isAdmin && <TabsContent value="texts" className="mt-6">
          <SiteTextsPanel />
        </TabsContent>}
        {isAdmin && <TabsContent value="sellers" className="mt-6">
          <SellersPanel />
        </TabsContent>}
      </Tabs>
    </StaffShell>
  );
}

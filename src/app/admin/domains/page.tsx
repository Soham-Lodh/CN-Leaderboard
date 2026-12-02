import type { Metadata } from "next";
import { requireGlobalStaffPage } from "@/lib/auth/guards";
import { listAdminDomains } from "@/lib/services/domains";
import { AdminShell } from "@/components/admin/shell";
import { Card, SectionTitle } from "@/components/ui";
import { ActionForm } from "@/components/admin/action-form";
import { DomainManagementList } from "@/components/admin/domain-management-list";
import { createDomainAction } from "../actions";

export const metadata: Metadata = { title: "Domains · Staff", robots: { index: false, follow: false } };

/** President/VP: full domain lifecycle management. */
export default async function AdminDomainsPage() {
  const ctx = await requireGlobalStaffPage();
  const domains = await listAdminDomains();

  return (
    <AdminShell
      title="Domains"
      description="Create, rename, archive and restore the chapter's domains."
      context={{
        globalRole: ctx.globalRole === "PRESIDENT" || ctx.globalRole === "VICE_PRESIDENT" ? ctx.globalRole : null,
        domains: [],
      }}
    >
      <Card>
        <SectionTitle>New domain</SectionTitle>
        <ActionForm key="create" action={createDomainAction} submitLabel="Create domain" className="mt-2 space-y-3" resetOnSuccess>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium">Name</span>
              <input name="name" required minLength={2} maxLength={80} className="input-base" placeholder="e.g. Cyber Security" />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium">Slug</span>
              <input name="slug" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" className="input-base" placeholder="e.g. cyber-security" />
            </label>
          </div>
          <p className="text-xs text-muted">
            Creating a domain is a write to the live leaderboard schema — it will appear publicly once active and has staff assignments.
          </p>
        </ActionForm>
      </Card>

      <DomainManagementList domains={domains} />
    </AdminShell>
  );
}

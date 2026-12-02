import type { Metadata } from "next";
import { requireGlobalStaffPage } from "@/lib/auth/guards";
import { listStaffOverview } from "@/lib/services/staff";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/shell";
import { Card, SectionTitle } from "@/components/ui";
import { ActionForm } from "@/components/admin/action-form";
import { StaffRoster } from "@/components/admin/staff-roster";
import {
  appointGlobalRoleAction,
  appointDomainRoleAction,
} from "../actions";

export const metadata: Metadata = { title: "Staff · Admin", robots: { index: false, follow: false } };

/** President/VP: provision staff, appoint/revoke roles. */
export default async function AdminStaffPage() {
  const ctx = await requireGlobalStaffPage();
  // Independent reads: fetch concurrently instead of sequentially.
  const [overview, domains, filterDomains] = await Promise.all([
    listStaffOverview(),
    prisma.domain.findMany({
      where: { archivedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.domain.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  return (
    <AdminShell
      title="Staff"
      description="Appoint President/VP, and assign domain leads/co-leads. Every change is audited."
      context={{
        globalRole: ctx.globalRole === "PRESIDENT" || ctx.globalRole === "VICE_PRESIDENT" ? ctx.globalRole : null,
        domains: [],
      }}
    >
      <Card>
        <SectionTitle>Appoint President / Vice President</SectionTitle>
        <ActionForm action={appointGlobalRoleAction} submitLabel="Appoint" className="mt-2 space-y-3">
          <div className="grid gap-3 sm:max-w-4xl sm:grid-cols-3">
            <label className="block space-y-1">
              <span className="text-sm font-medium">Name</span>
              <input name="displayName" required minLength={2} maxLength={120} className="input-base" placeholder="e.g. Full Name" />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium">Institutional email</span>
              <input name="email" type="email" required maxLength={120} className="input-base" placeholder="name@kiit.ac.in" />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium">Role</span>
              <select name="role" required className="input-base">
                <option value="VICE_PRESIDENT">Vice President</option>
                <option value="PRESIDENT">President</option>
              </select>
            </label>
          </div>
          <p className="text-xs text-muted">
            The name is saved to the staff account and shown throughout the roster. The last active President cannot be revoked while they hold the role.
          </p>
        </ActionForm>
      </Card>

      <Card>
        <SectionTitle>Assign domain lead / co-lead</SectionTitle>
        <ActionForm action={appointDomainRoleAction} submitLabel="Assign" className="mt-2 space-y-3">
          <div className="grid gap-3 sm:max-w-4xl sm:grid-cols-2 lg:grid-cols-4">
            <label className="block space-y-1">
              <span className="text-sm font-medium">Name</span>
              <input name="displayName" required minLength={2} maxLength={120} className="input-base" placeholder="e.g. Full Name" />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium">Institutional email</span>
              <input name="email" type="email" required maxLength={120} className="input-base" placeholder="name@kiit.ac.in" />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium">Domain</span>
              <select name="domainId" required className="input-base">
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-medium">Role</span>
              <select name="role" className="input-base">
                <option value="LEAD">Lead</option>
                <option value="CO_LEAD">Co-lead</option>
              </select>
            </label>
          </div>
          <p className="text-xs text-muted">
            The name is saved to the staff account and shown throughout the roster.
          </p>
        </ActionForm>
      </Card>

      <StaffRoster rows={overview.rows} domains={filterDomains} currentStaffId={ctx.staffAccountId} />
    </AdminShell>
  );
}

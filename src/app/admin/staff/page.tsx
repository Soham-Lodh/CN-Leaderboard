import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { requireGlobalStaffPage } from "@/lib/auth/guards";
import { listStaffOverview } from "@/lib/services/staff";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/shell";
import { Badge, Card, SectionTitle } from "@/components/ui";
import { ActionForm } from "@/components/admin/action-form";
import {
  provisionStaffAction,
  appointGlobalRoleAction,
  revokeGlobalRoleAction,
  appointDomainRoleAction,
  revokeDomainRoleAction,
} from "../actions";

export const metadata: Metadata = { title: "Staff · Admin", robots: { index: false, follow: false } };

const rosterRoles = ["PRESIDENT", "VICE_PRESIDENT", "LEAD", "CO_LEAD", "NO_ROLE"] as const;
type RosterRole = (typeof rosterRoles)[number] | "";

/** President/VP: provision staff, appoint/revoke roles. */
export default async function AdminStaffPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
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
  const params = await searchParams;
  const searchQuery = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const normalizedQuery = searchQuery.toLowerCase();
  const selectedDomain =
    typeof params.domain === "string" && filterDomains.some((domain) => domain.id === params.domain)
      ? params.domain
      : "";
  const selectedRole: RosterRole =
    typeof params.role === "string"
      ? rosterRoles.find((role) => role === params.role) ?? ""
      : "";
  const selectedStatus = params.status === "ACTIVE" || params.status === "REVOKED" ? params.status : "";
  const filteredStaff = overview.rows.filter((staff) => {
    const matchesSearch =
      !normalizedQuery ||
      `${staff.displayName ?? ""} ${staff.email}`.toLowerCase().includes(normalizedQuery);
    const matchesDomain =
      !selectedDomain || staff.domainAssignments.some((assignment) => assignment.domainId === selectedDomain);
    const matchesRole =
      !selectedRole ||
      (selectedRole === "NO_ROLE"
        ? !staff.globalRole && staff.domainAssignments.length === 0
        : selectedRole === "PRESIDENT" || selectedRole === "VICE_PRESIDENT"
          ? staff.globalRole === selectedRole
          : staff.domainAssignments.some(
              (assignment) =>
                assignment.role === selectedRole &&
                (!selectedDomain || assignment.domainId === selectedDomain),
            ));
    const matchesStatus = !selectedStatus || staff.status === selectedStatus;
    return matchesSearch && matchesDomain && matchesRole && matchesStatus;
  });

  const isSelf = (id: string) => id === ctx.staffAccountId;

  return (
    <AdminShell
      title="Staff"
      description="Provision institutional emails, appoint President/VP, and assign domain leads. Every change is audited."
      context={{
        globalRole: ctx.globalRole === "PRESIDENT" || ctx.globalRole === "VICE_PRESIDENT" ? ctx.globalRole : null,
        domains: [],
      }}
    >
      <Card>
        <SectionTitle>Provision a staff account</SectionTitle>
        <ActionForm action={provisionStaffAction} submitLabel="Provision" className="mt-2 space-y-3">
          <label className="block space-y-1">
            <span className="text-sm font-medium">Institutional email</span>
            <input name="email" type="email" required maxLength={120} className="input-base max-w-md" placeholder="name@kiit.ac.in" />
          </label>
          <p className="text-xs text-muted">
            Provisioning only creates the staff record — the person gains access after they sign in with Google and an active role is assigned.
          </p>
        </ActionForm>
      </Card>

      <Card>
        <SectionTitle>Appoint President / Vice President</SectionTitle>
        <ActionForm action={appointGlobalRoleAction} submitLabel="Appoint" className="mt-2 space-y-3">
          <div className="grid gap-3 sm:max-w-xl sm:grid-cols-2">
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
            The last active President cannot be revoked while they hold the role, protecting chapter continuity.
          </p>
        </ActionForm>
      </Card>

      <Card>
        <SectionTitle>Assign domain lead / co-lead</SectionTitle>
        <ActionForm action={appointDomainRoleAction} submitLabel="Assign" className="mt-2 space-y-3">
          <div className="grid gap-3 sm:max-w-2xl sm:grid-cols-3">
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
        </ActionForm>
      </Card>

      <section aria-label="Staff roster" className="space-y-2">
        <SectionTitle>
          Roster ({filteredStaff.length}{filteredStaff.length !== overview.rows.length ? ` of ${overview.rows.length}` : ""})
        </SectionTitle>
        <form method="get" role="search" className="grid gap-3 rounded-lg border border-line bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,2fr)_minmax(12rem,1fr)_minmax(12rem,1fr)_minmax(10rem,1fr)_auto]">
          <label htmlFor="staff-search" className="space-y-1">
            <span className="block text-sm font-medium">Search staff</span>
            <span className="relative block">
              <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <input
                id="staff-search"
                name="q"
                type="search"
                maxLength={80}
                defaultValue={searchQuery}
                placeholder="Name or institutional email"
                className="input-base pl-9"
              />
            </span>
          </label>
          <label htmlFor="staff-domain-filter" className="space-y-1">
            <span className="block text-sm font-medium">Domain</span>
            <select id="staff-domain-filter" name="domain" defaultValue={selectedDomain} className="input-base">
              <option value="">All domains</option>
              {filterDomains.map((domain) => (
                <option key={domain.id} value={domain.id}>{domain.name}</option>
              ))}
            </select>
          </label>
          <label htmlFor="staff-role-filter" className="space-y-1">
            <span className="block text-sm font-medium">Role</span>
            <select id="staff-role-filter" name="role" defaultValue={selectedRole} className="input-base">
              <option value="">All roles</option>
              <option value="PRESIDENT">President</option>
              <option value="VICE_PRESIDENT">Vice President</option>
              <option value="LEAD">Lead</option>
              <option value="CO_LEAD">Co-lead</option>
              <option value="NO_ROLE">No active role</option>
            </select>
          </label>
          <label htmlFor="staff-status-filter" className="space-y-1">
            <span className="block text-sm font-medium">Account status</span>
            <select id="staff-status-filter" name="status" defaultValue={selectedStatus} className="input-base">
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="REVOKED">Revoked</option>
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button type="submit" className="min-h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-white">
              Filter
            </button>
            {searchQuery || selectedDomain || selectedRole || selectedStatus ? (
              <Link href="/admin/staff" className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-muted hover:text-ink">
                Clear
              </Link>
            ) : null}
          </div>
        </form>
        {filteredStaff.length > 0 ? (
        <ul className="grid gap-3">
          {filteredStaff.map((s) => (
            <li key={s.id}>
              <Card className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{s.displayName ?? s.email}</span>
                      {s.globalRole ? <Badge tone="accent">{s.globalRole === "PRESIDENT" ? "President" : "Vice President"}</Badge> : null}
                      {s.status === "REVOKED" ? <Badge tone="muted">Revoked</Badge> : null}
                      {isSelf(s.id) ? <Badge tone="neutral">You</Badge> : null}
                    </div>
                    <p className="text-xs text-muted">
                      {s.email}
                      {s.lastLoginAt ? ` · last sign-in ${new Date(s.lastLoginAt).toLocaleString("en-IN", { dateStyle: "medium" })}` : " · never signed in"}
                    </p>
                    {s.domainAssignments.length > 0 ? (
                      <p className="mt-1 text-xs text-muted">
                        {s.domainAssignments.map((a) => `${a.role === "LEAD" ? "Lead" : "Co-lead"} of ${a.domainName}`).join(" · ")}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-line pt-2">
                  {s.domainAssignments.map((a) => (
                    <ActionForm
                      key={a.assignmentId}
                      action={revokeDomainRoleAction}
                      submitLabel={`Revoke ${a.role === "LEAD" ? "Lead" : "Co-lead"} (${a.domainName})`}
                      className="inline-flex"
                    >
                      <input type="hidden" name="assignmentId" value={a.assignmentId} />
                    </ActionForm>
                  ))}
                  {s.globalRole && s.globalAssignmentId ? (
                    <ActionForm action={revokeGlobalRoleAction} submitLabel={`Revoke ${s.globalRole === "PRESIDENT" ? "President" : "VP"}`} className="inline-flex">
                      <input type="hidden" name="assignmentId" value={s.globalAssignmentId} />
                    </ActionForm>
                  ) : null}
                </div>
              </Card>
            </li>
          ))}
        </ul>
        ) : (
          <Card>
            <p className="text-sm text-muted">No staff accounts match these filters.</p>
          </Card>
        )}
      </section>
    </AdminShell>
  );
}

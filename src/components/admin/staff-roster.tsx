"use client";

import { useState } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { Badge, Card, SectionTitle } from "@/components/ui";
import {
  revokeDomainRoleAction,
  revokeGlobalRoleAction,
} from "@/app/admin/actions";
import type { StaffRow } from "@/lib/services/staff";

interface FilterDomain {
  id: string;
  name: string;
}

const rosterRoles = ["PRESIDENT", "VICE_PRESIDENT", "LEAD", "CO_LEAD", "NO_ROLE"] as const;
type RosterRole = (typeof rosterRoles)[number] | "";
type AccountStatus = StaffRow["status"] | "";

function parseRole(value: string): RosterRole {
  return rosterRoles.find((role) => role === value) ?? "";
}

function parseStatus(value: string): AccountStatus {
  return value === "ACTIVE" || value === "REVOKED" ? value : "";
}

export function StaffRoster({
  rows,
  domains,
  currentStaffId,
}: {
  rows: StaffRow[];
  domains: FilterDomain[];
  currentStaffId: string;
}) {
  const [search, setSearch] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("");
  const [selectedRole, setSelectedRole] = useState<RosterRole>("");
  const [selectedStatus, setSelectedStatus] = useState<AccountStatus>("");
  const normalizedSearch = search.trim().toLowerCase();
  const filteredStaff = rows.filter((staff) => {
    const matchesSearch =
      !normalizedSearch ||
      `${staff.displayName ?? ""} ${staff.email}`.toLowerCase().includes(normalizedSearch);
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
  const hasFilters = Boolean(normalizedSearch || selectedDomain || selectedRole || selectedStatus);

  const clearFilters = () => {
    setSearch("");
    setSelectedDomain("");
    setSelectedRole("");
    setSelectedStatus("");
  };

  return (
    <section aria-label="Staff roster" className="space-y-2">
      <SectionTitle>
        Roster ({filteredStaff.length}{hasFilters ? ` of ${rows.length}` : ""})
      </SectionTitle>
      <div
        role="search"
        aria-label="Filter staff roster"
        className="grid gap-3 rounded-lg border border-line bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,2fr)_minmax(12rem,1fr)_minmax(12rem,1fr)_minmax(10rem,1fr)_auto]"
      >
        <label htmlFor="staff-search" className="space-y-1">
          <span className="block text-sm font-medium">Search staff</span>
          <input
            id="staff-search"
            type="search"
            maxLength={80}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name or institutional email"
            className="input-base"
          />
        </label>
        <label htmlFor="staff-domain-filter" className="space-y-1">
          <span className="block text-sm font-medium">Domain</span>
          <select
            id="staff-domain-filter"
            value={selectedDomain}
            onChange={(event) => setSelectedDomain(event.target.value)}
            className="input-base"
          >
            <option value="">All domains</option>
            {domains.map((domain) => (
              <option key={domain.id} value={domain.id}>{domain.name}</option>
            ))}
          </select>
        </label>
        <label htmlFor="staff-role-filter" className="space-y-1">
          <span className="block text-sm font-medium">Role</span>
          <select
            id="staff-role-filter"
            value={selectedRole}
            onChange={(event) => setSelectedRole(parseRole(event.target.value))}
            className="input-base"
          >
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
          <select
            id="staff-status-filter"
            value={selectedStatus}
            onChange={(event) => setSelectedStatus(parseStatus(event.target.value))}
            className="input-base"
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="REVOKED">Revoked</option>
          </select>
        </label>
        <div className="flex items-end">
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-muted hover:text-ink"
            >
              Clear
            </button>
          ) : null}
        </div>
      </div>
      {filteredStaff.length > 0 ? (
        <ul className="grid gap-3">
          {filteredStaff.map((staff) => (
            <li key={staff.id}>
              <Card className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{staff.displayName ?? staff.email}</span>
                      {staff.globalRole ? (
                        <Badge tone="accent">
                          {staff.globalRole === "PRESIDENT" ? "President" : "Vice President"}
                        </Badge>
                      ) : null}
                      {staff.status === "REVOKED" ? <Badge tone="muted">Revoked</Badge> : null}
                      {staff.id === currentStaffId ? <Badge tone="neutral">You</Badge> : null}
                    </div>
                    <p className="text-xs text-muted">
                      {staff.email}
                      {staff.lastLoginAt
                        ? ` · last sign-in ${new Date(staff.lastLoginAt).toLocaleString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })}`
                        : " · never signed in"}
                    </p>
                    {staff.domainAssignments.length > 0 ? (
                      <p className="mt-1 text-xs text-muted">
                        {staff.domainAssignments
                          .map((assignment) => `${assignment.role === "LEAD" ? "Lead" : "Co-lead"} of ${assignment.domainName}`)
                          .join(" · ")}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-line pt-2">
                  {staff.domainAssignments.map((assignment) => (
                    <ActionForm
                      key={assignment.assignmentId}
                      action={revokeDomainRoleAction}
                      submitLabel={`Revoke ${assignment.role === "LEAD" ? "Lead" : "Co-lead"} (${assignment.domainName})`}
                      className="inline-flex"
                    >
                      <input type="hidden" name="assignmentId" value={assignment.assignmentId} />
                    </ActionForm>
                  ))}
                  {staff.globalRole && staff.globalAssignmentId ? (
                    <ActionForm
                      action={revokeGlobalRoleAction}
                      submitLabel={`Revoke ${staff.globalRole === "PRESIDENT" ? "President" : "VP"}`}
                      className="inline-flex"
                    >
                      <input type="hidden" name="assignmentId" value={staff.globalAssignmentId} />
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
  );
}

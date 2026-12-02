"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { DeleteDomainForm } from "@/components/admin/delete-domain-form";
import { Badge, Card, SectionTitle } from "@/components/ui";
import {
  deleteDomainAction,
  renameDomainAction,
  setDomainArchivedAction,
} from "@/app/admin/actions";
import type { AdminDomainRow } from "@/lib/services/domains";

export function DomainManagementList({ domains }: { domains: AdminDomainRow[] }) {
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();
  const filteredDomains = domains.filter((domain) =>
    `${domain.name} ${domain.slug}`.toLowerCase().includes(normalizedSearch),
  );
  const hasSearch = normalizedSearch.length > 0;

  return (
    <section className="space-y-3" aria-label="All domains">
      <SectionTitle>
        All domains ({filteredDomains.length}{hasSearch ? ` of ${domains.length}` : ""})
      </SectionTitle>
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor="domain-search" className="w-full max-w-md space-y-1">
          <span className="block text-sm font-medium">Search by name or slug</span>
          <input
            id="domain-search"
            type="search"
            maxLength={80}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="e.g. Web Development"
            className="input-base"
          />
        </label>
        {search ? (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="inline-flex min-h-11 items-center px-3 text-sm font-medium text-muted hover:text-ink"
          >
            Clear
          </button>
        ) : null}
      </div>
      {filteredDomains.length > 0 ? (
        <ul className="grid gap-3">
          {filteredDomains.map((domain) => (
            <li key={domain.id}>
              <Card className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">{domain.name}</h3>
                      {domain.archivedAt ? <Badge tone="muted">Archived</Badge> : <Badge tone="success">Active</Badge>}
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-faint">{domain.slug}</p>
                    {domain.description ? <p className="mt-1 text-xs text-muted">{domain.description}</p> : null}
                    <p className="mt-1 text-xs text-muted">
                      Lead: {domain.lead ?? "None yet"}{domain.coLead ? ` · Co-lead: ${domain.coLead}` : ""} · {domain.activeMembers} active members
                    </p>
                  </div>
                  <Link href={`/admin/domains/${domain.id}`} className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-accent-dark">
                    Open <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>

                <div className="grid gap-3 border-t border-line pt-3 sm:grid-cols-2">
                  <ActionForm action={renameDomainAction} submitLabel="Rename" className="space-y-2">
                    <input type="hidden" name="domainId" value={domain.id} />
                    <input
                      name="name"
                      required
                      minLength={2}
                      maxLength={80}
                      defaultValue={domain.name}
                      aria-label={`Rename ${domain.name}`}
                      className="input-base"
                    />
                  </ActionForm>
                  <ActionForm action={setDomainArchivedAction} submitLabel={domain.archivedAt ? "Restore" : "Archive"} className="space-y-2">
                    <input type="hidden" name="domainId" value={domain.id} />
                    <input type="hidden" name="archived" value={domain.archivedAt ? "false" : "true"} />
                    <p className="text-xs text-muted">
                      {domain.archivedAt
                        ? "Restoring makes the domain publicly visible again."
                        : "Archiving hides the domain from the public leaderboard. Members and their scores are kept."}
                    </p>
                  </ActionForm>
                  <div className="border-t border-line pt-3 sm:col-span-2">
                    <DeleteDomainForm action={deleteDomainAction} domainId={domain.id} domainName={domain.name} />
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Card>
          <p className="text-sm text-muted">
            {hasSearch ? `No domains match “${search}”. Try a different name or slug.` : "No domains have been created yet."}
          </p>
        </Card>
      )}
    </section>
  );
}

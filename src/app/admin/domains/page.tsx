import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { requireGlobalStaffPage } from "@/lib/auth/guards";
import { listAdminDomains } from "@/lib/services/domains";
import { AdminShell } from "@/components/admin/shell";
import { Card, Badge, SectionTitle } from "@/components/ui";
import { ActionForm } from "@/components/admin/action-form";
import { DeleteDomainForm } from "@/components/admin/delete-domain-form";
import { createDomainAction, deleteDomainAction, renameDomainAction, setDomainArchivedAction } from "../actions";

export const metadata: Metadata = { title: "Domains · Staff", robots: { index: false, follow: false } };

/** President/VP: full domain lifecycle management. */
export default async function AdminDomainsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireGlobalStaffPage();
  const domains = await listAdminDomains();
  const params = await searchParams;
  const searchQuery = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const normalizedQuery = searchQuery.toLowerCase();
  const filteredDomains = normalizedQuery
    ? domains.filter((domain) =>
        `${domain.name} ${domain.slug}`.toLowerCase().includes(normalizedQuery),
      )
    : domains;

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

      <section className="space-y-3" aria-label="All domains">
        <SectionTitle>
          All domains ({filteredDomains.length}{searchQuery ? ` of ${domains.length}` : ""})
        </SectionTitle>
        <form method="get" role="search" className="flex flex-wrap items-end gap-2">
          <label htmlFor="domain-search" className="w-full max-w-md space-y-1">
            <span className="block text-sm font-medium">Search by name or slug</span>
            <span className="relative block">
              <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <input
                id="domain-search"
                name="q"
                type="search"
                maxLength={80}
                defaultValue={searchQuery}
                placeholder="e.g. Web Development"
                className="input-base pl-9"
              />
            </span>
          </label>
          <button type="submit" className="min-h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-white">
            Search
          </button>
          {searchQuery ? (
            <Link href="/admin/domains" className="inline-flex min-h-11 items-center px-3 text-sm font-medium text-muted hover:text-ink">
              Clear
            </Link>
          ) : null}
        </form>
        {filteredDomains.length > 0 ? (
          <ul className="grid gap-3">
            {filteredDomains.map((d) => (
              <li key={d.id}>
              <Card className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">{d.name}</h3>
                      {d.archivedAt ? <Badge tone="muted">Archived</Badge> : <Badge tone="success">Active</Badge>}
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-faint">{d.slug}</p>
                    {d.description ? <p className="mt-1 text-xs text-muted">{d.description}</p> : null}
                    <p className="mt-1 text-xs text-muted">
                      Lead: {d.lead ?? "None yet"}{d.coLead ? ` · Co-lead: ${d.coLead}` : ""} · {d.activeMembers} active members
                    </p>
                  </div>
                  <Link href={`/admin/domains/${d.id}`} className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-accent-dark">
                    Open <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>

                <div className="grid gap-3 border-t border-line pt-3 sm:grid-cols-2">
                  <ActionForm action={renameDomainAction} submitLabel="Rename" className="space-y-2">
                    <input type="hidden" name="domainId" value={d.id} />
                    <input
                      name="name"
                      required
                      minLength={2}
                      maxLength={80}
                      defaultValue={d.name}
                      aria-label={`Rename ${d.name}`}
                      className="input-base"
                    />
                  </ActionForm>
                  <ActionForm action={setDomainArchivedAction} submitLabel={d.archivedAt ? "Restore" : "Archive"} className="space-y-2">
                    <input type="hidden" name="domainId" value={d.id} />
                    <input type="hidden" name="archived" value={d.archivedAt ? "false" : "true"} />
                    <p className="text-xs text-muted">
                      {d.archivedAt
                        ? "Restoring makes the domain publicly visible again."
                        : "Archiving hides the domain from the public leaderboard. Members and their scores are kept."}
                    </p>
                  </ActionForm>
                  <div className="border-t border-line pt-3 sm:col-span-2">
                    <DeleteDomainForm action={deleteDomainAction} domainId={d.id} domainName={d.name} />
                  </div>
                </div>
              </Card>
              </li>
            ))}
          </ul>
        ) : (
          <Card>
            <p className="text-sm text-muted">No domains match “{searchQuery}”. Try a different name or slug.</p>
          </Card>
        )}
      </section>
    </AdminShell>
  );
}

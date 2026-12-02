import { AdminShellSkeleton, TableSkeleton } from "@/components/skeletons";

/** Mirrors /admin/audit: searchable domain selector and audit table. */
export default function AdminAuditLoading() {
  return (
    <AdminShellSkeleton>
      <div className="space-y-2">
        <div className="h-4 w-16 motion-safe:animate-pulse rounded bg-surface" />
        <div className="h-11 max-w-md motion-safe:animate-pulse rounded-lg border border-line bg-surface" />
      </div>
      <TableSkeleton rows={6} cols={4} />
    </AdminShellSkeleton>
  );
}

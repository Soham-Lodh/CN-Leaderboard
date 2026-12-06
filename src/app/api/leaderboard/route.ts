import { NextRequest, NextResponse } from "next/server";
import { getLeaderboard, listActiveDomains } from "@/lib/services/leaderboard";
import { leaderboardQuerySchema } from "@/lib/validation";

/**
 * Read-only public JSON feed of the same cached leaderboard DTO the
 * page uses. Queries are validated; no auth and no writes are ever
 * accepted here (untrusted clients cannot cause cache misses at
 * attacker-chosen keys beyond normal size limits, and the response
 * body contains only public fields).
 *
 * Standings are per-domain only (the cross-domain aggregate that summed
 * every membership was retired), so `domains=<slug>` is required.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const parsed = leaderboardQuerySchema.safeParse({
    domains: url.searchParams.get("domains") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
    page: url.searchParams.get("page") ?? undefined,
  });
  const query = parsed.success ? parsed.data : leaderboardQuerySchema.parse({});

  if (!query.domains) {
    return NextResponse.json(
      { error: "DOMAIN_REQUIRED", message: "Select a domain: ?domains=<slug>" },
      { status: 400, headers: { "cache-control": "private, no-store" } },
    );
  }

  const domains = await listActiveDomains();
  const selected = domains.find((domain) => domain.slug === query.domains);

  if (!selected) {
    return NextResponse.json(
      { error: "DOMAIN_NOT_FOUND", message: "No active domain with that slug" },
      { status: 404, headers: { "cache-control": "private, no-store" } },
    );
  }

  const data = await getLeaderboard([selected.id], query.q, query.page);

  return NextResponse.json(data, {
    // Freshness comes from the Next data cache (25s TTL + immediate
    // tag invalidation after writes). Middleware marks /api private
    // no-store; an unsynchronized CDN s-maxage would keep stale
    // results after mutations and is deliberately not emitted.
    headers: { "cache-control": "private, no-store" },
  });
}

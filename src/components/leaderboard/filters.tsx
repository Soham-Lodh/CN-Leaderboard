"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Search, X } from "lucide-react";
import { cn } from "../ui";
import type { PublicDomain } from "@/lib/services/leaderboard";

/**
 * Two untrusted sources drive the same URL querystring: the search
 * input and the domain chips. Server State (the URL) owns the truth;
 * the server re-renders the list from freshly validated params.
 */
export function LeaderboardFilters({ domains }: { domains: PublicDomain[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const selectedDomainSlug = (params.get("domains") ?? "").split(",").find(Boolean);
  const urlQuery = params.get("q") ?? "";
  const [inputValue, setInputValue] = useState(urlQuery);
  const [domainSearch, setDomainSearch] = useState("");
  const [isDomainMenuOpen, setIsDomainMenuOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const domainMenuRef = useRef<HTMLDivElement>(null);
  const domainTriggerRef = useRef<HTMLButtonElement>(null);
  const domainSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputValue(urlQuery);
  }, [urlQuery]);

  const push = useCallback(
    (mutate: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(params.toString());
      mutate(next);
      next.delete("page");
      startTransition(() => {
        router.replace(`/leaderboard${next.size > 0 ? `?${next}` : ""}`, { scroll: false });
      });
    },
    [params, router],
  );

  const onSearch = (value: string) => {
    setInputValue(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      push((next) => {
        if (value.trim()) next.set("q", value.trim());
        else next.delete("q");
      });
    }, 300);
  };

  useEffect(() => {
    if (!isDomainMenuOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!domainMenuRef.current?.contains(event.target as Node)) setIsDomainMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    domainSearchRef.current?.focus();
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [isDomainMenuOpen]);

  const selectDomain = (slug?: string) => {
    push((next) => {
      if (slug) next.set("domains", slug);
      else next.delete("domains");
    });
    setIsDomainMenuOpen(false);
    domainTriggerRef.current?.focus();
  };

  const selectedDomain = domains.find((domain) => domain.slug === selectedDomainSlug);
  const visibleDomains = domains.filter((domain) =>
    domain.name.toLowerCase().includes(domainSearch.trim().toLowerCase()),
  );

  return (
    <section aria-label="Leaderboard filters" className="space-y-4">
      <div>
        <label htmlFor="leaderboard-search" className="mb-1.5 block text-sm font-medium">
          Search name or roll number
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-faint">
            <Search size={16} aria-hidden="true" />
          </span>
          <input
            id="leaderboard-search"
            type="search"
            value={inputValue}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="e.g. Riya or 2105234"
            className="w-full rounded-lg border border-line bg-white py-2.5 pl-9 pr-9 text-sm outline-none placeholder:text-faint focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          {inputValue ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onSearch("")}
              className="absolute inset-y-0 right-1 flex items-center px-2 text-faint hover:text-ink"
            >
              <X size={16} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="min-w-0 space-y-1.5">
        <p className="block text-sm font-medium" id="domain-filter-label">Domain</p>
        <div className="relative max-w-md" ref={domainMenuRef}>
          <button
            ref={domainTriggerRef}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={isDomainMenuOpen}
            aria-labelledby="domain-filter-label domain-filter-value"
            onClick={() => {
              setDomainSearch("");
              setIsDomainMenuOpen((open) => !open);
            }}
            className={cn(
              "flex min-h-11 w-full items-center justify-between rounded-lg border border-line bg-white px-3 text-left text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20",
              isPending && "opacity-70",
            )}
          >
            <span id="domain-filter-value" className={selectedDomain ? "text-ink" : "text-muted"}>
              {selectedDomain?.name ?? "All domains"}
            </span>
            <ChevronDown size={16} aria-hidden="true" className="text-faint" />
          </button>

          {isDomainMenuOpen ? (
            <div className="absolute z-20 mt-1 w-full rounded-lg border border-line bg-white p-2 shadow-lg">
              <label htmlFor="domain-search" className="sr-only">Search domains</label>
              <input
                ref={domainSearchRef}
                id="domain-search"
                type="search"
                value={domainSearch}
                onChange={(event) => setDomainSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setIsDomainMenuOpen(false);
                    domainTriggerRef.current?.focus();
                  }
                }}
                placeholder="Search domains"
                className="mb-2 w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
              <div role="listbox" aria-label="Domains" className="max-h-60 overflow-y-auto">
                <button
                  type="button"
                  role="option"
                  aria-selected={!selectedDomain}
                  onClick={() => selectDomain()}
                  className="min-h-10 w-full rounded-md px-3 text-left text-sm text-muted hover:bg-surface aria-selected:bg-accent-soft aria-selected:text-accent-dark"
                >
                  All domains
                </button>
                {visibleDomains.map((domain) => (
                  <button
                    key={domain.id}
                    type="button"
                    role="option"
                    aria-selected={selectedDomain?.slug === domain.slug}
                    onClick={() => selectDomain(domain.slug)}
                    className="min-h-10 w-full rounded-md px-3 text-left text-sm text-muted hover:bg-surface aria-selected:bg-accent-soft aria-selected:text-accent-dark"
                  >
                    {domain.name}
                  </button>
                ))}
                {visibleDomains.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-muted">No matching domains</p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
        <p className="text-xs text-muted">Select one domain to see only its members.</p>
      </div>
    </section>
  );
}

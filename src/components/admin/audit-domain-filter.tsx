"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/components/ui";

interface AuditDomain {
  id: string;
  name: string;
}

export function AuditDomainFilter({
  domains,
  selectedDomainId,
}: {
  domains: AuditDomain[];
  selectedDomainId: string;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const selectedDomain = domains.find((domain) => domain.id === selectedDomainId);
  const visibleDomains = domains.filter((domain) =>
    `${domain.name} ${domain.id}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    searchRef.current?.focus();
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [isOpen]);

  const selectDomain = (domainId: string) => {
    router.push(`/admin/audit?domain=${encodeURIComponent(domainId)}`);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium" id="audit-domain-label">Domain</p>
      <div className="relative max-w-md" ref={menuRef}>
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-labelledby="audit-domain-label audit-domain-value"
          onClick={() => {
            setSearch("");
            setIsOpen((open) => !open);
          }}
          className="flex min-h-11 w-full items-center justify-between rounded-lg border border-line bg-white px-3 text-left text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        >
          <span id="audit-domain-value" className="text-ink">
            {selectedDomain?.name ?? "Select domain"}
          </span>
          <ChevronDown size={16} aria-hidden="true" className="text-faint" />
        </button>

        {isOpen ? (
          <div className="absolute z-20 mt-1 w-full rounded-lg border border-line bg-white p-2 shadow-lg">
            <label htmlFor="audit-domain-search" className="sr-only">Search domains</label>
            <input
              ref={searchRef}
              id="audit-domain-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setIsOpen(false);
                  triggerRef.current?.focus();
                }
              }}
              placeholder="Search domains"
              className="mb-2 w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            <div role="listbox" aria-label="Domains" className="max-h-60 overflow-y-auto">
              {visibleDomains.map((domain) => (
                <button
                  key={domain.id}
                  type="button"
                  role="option"
                  aria-selected={domain.id === selectedDomainId}
                  onClick={() => selectDomain(domain.id)}
                  className={cn(
                    "min-h-10 w-full rounded-md px-3 text-left text-sm hover:bg-surface",
                    domain.id === selectedDomainId
                      ? "bg-accent-soft text-accent-dark"
                      : "text-muted",
                  )}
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
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input } from "@components/ui/input";
import { searchApi } from "../apis";
import type { BookItem } from "@domain/books";

export function SearchBar({
  placeholder = "Tìm kiếm sách, tác giả...",
}: {
  placeholder?: string;
}) {
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<BookItem[]>([]);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const timer = setTimeout(async () => {
      try {
        const res = await searchApi.autocomplete(trimmed);
        if (res.status && res.data) {
          setResults(res.data.books || []);
          setOpen(true);
        }
      } catch {
        setResults([]);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="relative w-full">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6B6B]" />
      <Input
        value={query}
        onChange={(e) => {
          const val = e.target.value;
          setQuery(val);
          if (!val.trim()) {
            setResults([]);
            setOpen(false);
          }
        }}
        onFocus={() => results.length > 0 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        placeholder={placeholder}
        className="h-9 rounded-full border-transparent bg-[#F9F9F9] pl-10 pr-4 text-sm placeholder:text-[#6B6B6B] focus-visible:border-[#E6E6E6] focus-visible:bg-white"
      />
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-11 z-40 rounded-xl border border-[#E6E6E6] bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
          {results.map((book) => (
            <Link
              key={book.id}
              href={`/books/${book.slug || book.product_key}`}
              className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-[#F9F9F9]"
            >
              <span className="font-serif font-medium text-[#242424] truncate">
                {book.name}
              </span>
              {book.author && (
                <span className="text-xs text-[#6B6B6B] shrink-0 max-w-[40%] truncate">
                  {book.author}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

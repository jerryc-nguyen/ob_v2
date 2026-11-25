"use client";

import * as React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input } from "@components/ui/input";
import { searchApi } from "../apis";
import type { BookItem } from "@domain/books";

export function SearchBar({ placeholder = "Tìm kiếm tên sách, tác giả..." }: { placeholder?: string }) {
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
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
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
        className="pl-9"
      />
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-10 z-40 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg">
          {results.map((book) => (
            <Link
              key={book.id}
              href={`/books/${book.slug || book.product_key}`}
              className="flex items-center justify-between rounded-md px-3 py-2 text-sm hover:bg-slate-50"
            >
              <span className="font-medium text-slate-900 truncate">{book.name}</span>
              {book.author && <span className="ml-2 text-xs text-slate-400 shrink-0">{book.author}</span>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

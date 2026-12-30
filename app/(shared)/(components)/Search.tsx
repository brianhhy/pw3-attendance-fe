"use client";

import { Search as SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";

interface SearchProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  placeholder?: string;
}

export default function Search({ searchQuery, onSearchChange, placeholder = "이름 검색" }: SearchProps) {
  return (
    <div className="relative w-full max-w-64">
      <SearchIcon aria-hidden="true" strokeWidth={1.5} className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-gray-500 dark:text-gray-400" />
      <Input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={searchQuery}
        onChange={(event) => onSearchChange(event.target.value)}
        className="pl-9"
      />
    </div>
  );
}

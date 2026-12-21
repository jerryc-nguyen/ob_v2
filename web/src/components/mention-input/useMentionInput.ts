"use client";

import * as React from "react";
import {
  findActiveMentionQuery,
  parseMarkupToDisplay,
  serializeDisplayToMarkup,
} from "./mention-markup";
import type { ActiveMentionQuery, MentionOption } from "./types";

interface UseMentionInputParams {
  value: string;
  onChange: (value: string) => void;
  fetchSuggestions: (query: string) => Promise<MentionOption[]>;
  debounceMs?: number;
  onSubmitShortcut?: () => void;
}

export function useMentionInput({
  value,
  onChange,
  fetchSuggestions,
  debounceMs = 120,
  onSubmitShortcut,
}: UseMentionInputParams) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mentionMapRef = React.useRef<Map<string, string>>(new Map());
  const isComposingRef = React.useRef(false);

  const parsed = React.useMemo(() => parseMarkupToDisplay(value), [value]);
  const displayValue = parsed.displayText;

  React.useEffect(() => {
    if (!value) {
      mentionMapRef.current.clear();
      return;
    }
    for (const [k, v] of parsed.mentions.entries()) {
      mentionMapRef.current.set(k, v);
    }
  }, [value, parsed.mentions]);

  const [activeQuery, setActiveQuery] = React.useState<ActiveMentionQuery | null>(null);
  const [suggestions, setSuggestions] = React.useState<MentionOption[]>([]);
  const [focusedIndex, setFocusedIndex] = React.useState(0);

  // Dismiss dropdown on outside click
  React.useEffect(() => {
    if (!activeQuery) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveQuery(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [activeQuery]);

  // Debounced async suggestion fetch
  React.useEffect(() => {
    if (!activeQuery) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const items = await fetchSuggestions(activeQuery.query);
        if (!cancelled) {
          setSuggestions(items);
          setFocusedIndex(0);
        }
      } catch {
        if (!cancelled) setSuggestions([]);
      }
    }, activeQuery.query ? debounceMs : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeQuery, fetchSuggestions, debounceMs]);

  const visibleSuggestions = activeQuery ? suggestions : [];

  const getCombinedMentions = () => {
    const merged = new Map<string, string>(mentionMapRef.current);
    for (const [k, v] of parsed.mentions.entries()) {
      merged.set(k, v);
    }
    return merged;
  };

  const updateMentionTrigger = (text: string, caretPos: number) => {
    if (isComposingRef.current) return;
    setActiveQuery(findActiveMentionQuery(text, caretPos));
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextDisplay = e.target.value;
    onChange(serializeDisplayToMarkup(nextDisplay, getCombinedMentions()));
    updateMentionTrigger(nextDisplay, e.target.selectionStart ?? nextDisplay.length);
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
  };

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLTextAreaElement>) => {
    isComposingRef.current = false;
    const el = e.currentTarget;
    onChange(serializeDisplayToMarkup(el.value, getCombinedMentions()));
    updateMentionTrigger(el.value, el.selectionStart ?? el.value.length);
  };

  const handleSelectSuggestion = (option: MentionOption) => {
    if (!activeQuery) return;
    mentionMapRef.current.set(option.display, option.id);
    const before = displayValue.slice(0, activeQuery.start);
    const after = displayValue.slice(activeQuery.end);
    const inserted = `@${option.display} `;
    const nextDisplay = `${before}${inserted}${after}`;

    onChange(serializeDisplayToMarkup(nextDisplay, getCombinedMentions()));
    setActiveQuery(null);

    const nextCaret = before.length + inserted.length;
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isComposingRef.current || e.nativeEvent.isComposing) return;

    if (activeQuery && visibleSuggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % visibleSuggestions.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedIndex(
          (prev) => (prev - 1 + visibleSuggestions.length) % visibleSuggestions.length
        );
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        const chosen = visibleSuggestions[focusedIndex] ?? visibleSuggestions[0];
        if (chosen) handleSelectSuggestion(chosen);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setActiveQuery(null);
        return;
      }
    }

    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && onSubmitShortcut) {
      e.preventDefault();
      onSubmitShortcut();
    }
  };

  return {
    textareaRef,
    containerRef,
    displayValue,
    visibleSuggestions,
    focusedIndex,
    setFocusedIndex,
    handleChange,
    handleKeyDown,
    handleCompositionStart,
    handleCompositionEnd,
    handleSelectSuggestion,
  };
}

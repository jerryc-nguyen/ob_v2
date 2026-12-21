export interface MentionOption {
  id: string;
  display: string;
  subtitle?: string;
  avatarUrl?: string | null;
}

export interface ActiveMentionQuery {
  start: number;
  end: number;
  query: string;
}

export interface MentionInputProps {
  value: string;
  onChange: (value: string) => void;
  fetchSuggestions: (query: string) => Promise<MentionOption[]>;
  placeholder?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
  minHeightClass?: string;
  borderless?: boolean;
  debounceMs?: number;
  onSubmitShortcut?: () => void;
}

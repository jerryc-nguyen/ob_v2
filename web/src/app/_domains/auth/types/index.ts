export interface UserProfile {
  id: number;
  slug: string;
  email: string;
  name: string;
  avatar_url: string | null;
  about?: string | null;
  city?: string | null;
  role: string;
  available_books_count?: number;
}

export interface AuthSessionResponse {
  token: string;
  user: UserProfile;
}

export interface OAuthLoginPayload {
  provider: "google_oauth2" | "facebook";
  id_token?: string;
  access_token?: string;
}

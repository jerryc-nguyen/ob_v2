export interface ApiMeta {
  current_page: number;
  total_pages: number;
  total_count: number;
}

export interface ApiResponse<T> {
  status: boolean;
  code: number;
  data: T;
  message: string;
}

export interface PaginatedData<T> {
  items: T[];
  meta: ApiMeta;
}

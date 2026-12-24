export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresAt: string;
}

export interface WasteItem {
  name: string;
  isHazardous: boolean;
  dangerDetails: string;
  components: string[];
  recyclingSteps: string;
  safeHandling: string;
  categoryKey: string;
  source: string;
  reviewStatus: string;
  reviewRequired: boolean;
}

export interface ScanRecord {
  id: number;
  itemName: string;
  category: string;
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  data: T;
  timestamp: string;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string>;
}

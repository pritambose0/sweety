export interface ApiFieldError {
  field?: string;
  message?: string;
  [key: string]: unknown;
}

export interface ApiResponse<T> {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T;
  errors?: ApiFieldError[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

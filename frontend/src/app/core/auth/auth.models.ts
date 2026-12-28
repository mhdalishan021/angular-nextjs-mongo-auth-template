export interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  isEmailVerified: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type OtpPurpose = "verify-email" | "password-reset";

export interface ApiErrorBody {
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
}

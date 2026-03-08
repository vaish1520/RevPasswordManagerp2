// models/user.model.ts
export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  phoneNumber: string;
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  username: string;
  email: string;
  fullName: string;
  twoFactorEnabled: boolean;
}

export interface RegisterRequest {
  username: string;
  email: string;
  masterPassword: string;
  fullName?: string;
  phoneNumber?: string;
  securityQuestions: SecurityQuestionRequest[];
}

export interface LoginRequest {
  usernameOrEmail: string;
  masterPassword: string;
}

export interface SecurityQuestionRequest {
  question: string;
  answer: string;
}

export interface SecurityQuestion {
  id: number;
  question: string;
}

// models/password-entry.model.ts
export type Category = 'SOCIAL_MEDIA' | 'BANKING' | 'EMAIL' | 'SHOPPING' | 'WORK' | 'OTHER';
export type PasswordStrength = 'WEAK' | 'MEDIUM' | 'STRONG' | 'VERY_STRONG';

export interface PasswordEntry {
  id: number;
  accountName: string;
  websiteUrl: string;
  usernameOrEmail: string;
  category: Category;
  notes: string;
  isFavorite: boolean;
  passwordStrength: PasswordStrength;
  createdAt: string;
  updatedAt: string;
}

export interface PasswordEntryDetail extends PasswordEntry {
  password: string;
}

export interface CreatePasswordEntry {
  accountName: string;
  websiteUrl?: string;
  usernameOrEmail?: string;
  password: string;
  category: Category;
  notes?: string;
  isFavorite?: boolean;
}

export interface DashboardStats {
  totalPasswords: number;
  weakPasswords: number;
  favoritePasswords: number;
  recentPasswords: PasswordEntry[];
}

export interface SecurityAuditReport {
  weakPasswords: PasswordEntry[];
  reusedPasswords: PasswordEntry[];
  oldPasswords: PasswordEntry[];
  totalVulnerable: number;
}

// models/generator.model.ts
export interface GenerateRequest {
  length: number;
  includeUppercase: boolean;
  includeLowercase: boolean;
  includeNumbers: boolean;
  includeSpecial: boolean;
  excludeSimilar: boolean;
}

export interface GeneratedPassword {
  password: string;
  strength: PasswordStrength;
}

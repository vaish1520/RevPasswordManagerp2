import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../models';
import { Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = 'http://localhost:8080/api';
  private currentUserSubject = new BehaviorSubject<AuthResponse | null>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {
    const stored = localStorage.getItem('auth');
    if (stored) {
      this.currentUserSubject.next(JSON.parse(stored));
    }
  }

  get isLoggedIn(): boolean {
    return !!this.currentUserSubject.value?.token;
  }

  get currentUser(): AuthResponse | null {
    return this.currentUserSubject.value;
  }

  get token(): string | null {
    return this.currentUserSubject.value?.token ?? null;
  }

  register(data: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, data).pipe(
      tap(res => this.setAuth(res))
    );
  }

  login(data: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, data).pipe(
      tap(res => this.setAuth(res))
    );
  }

  logout(): void {
    localStorage.removeItem('auth');
    this.currentUserSubject.next(null);
    this.router.navigate(['/auth/login']);
  }

  private setAuth(res: AuthResponse): void {
    localStorage.setItem('auth', JSON.stringify(res));
    this.currentUserSubject.next(res);
  }

  getProfile(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/users/profile`);
  }

  updateProfile(data: Partial<User>): Observable<any> {
    return this.http.put(`${this.apiUrl}/users/profile`, data);
  }

  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/users/change-password`, { currentPassword, newPassword });
  }

  verifyMasterPassword(password: string): Observable<{ valid: boolean }> {
    return this.http.post<{ valid: boolean }>(`${this.apiUrl}/users/verify-master-password`, { masterPassword: password });
  }

  sendVerificationCode(): Observable<{ message: string; code: string }> {
    return this.http.post<any>(`${this.apiUrl}/users/send-verification-code`, {});
  }

  validateVerificationCode(code: string): Observable<{ valid: boolean }> {
    return this.http.post<{ valid: boolean }>(`${this.apiUrl}/users/validate-verification-code`, { code });
  }

  toggleTwoFactor(enable: boolean, masterPassword: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/users/two-factor`, { enable, masterPassword });
  }

  getSecurityQuestions(usernameOrEmail: string): Observable<any[]> {
    return this.http.post<any[]>(`${this.apiUrl}/auth/recover-password/questions`, { usernameOrEmail });
  }

  recoverPassword(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/recover-password`, data);
  }

  getUserSecurityQuestions(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/users/security-questions`);
  }

  sendRecoveryOtp(usernameOrEmail: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/recover/send-otp`, { usernameOrEmail });
  }

  validateRecoveryOtp(usernameOrEmail: string, code: string): Observable<{ valid: boolean }> {
    return this.http.post<{ valid: boolean }>(`${this.apiUrl}/auth/recover/validate-otp`, { usernameOrEmail, code });
  }

  recoverPasswordViaOtp(usernameOrEmail: string, code: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/recover/reset-via-otp`, { usernameOrEmail, code, newPassword });
  }
}

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CreatePasswordEntry, DashboardStats, GenerateRequest,
  GeneratedPassword, PasswordEntry, PasswordEntryDetail, SecurityAuditReport
} from '../models';

@Injectable({ providedIn: 'root' })
export class PasswordService {
  private apiUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient) {}

  getAll(search?: string, category?: string, sortBy?: string): Observable<PasswordEntry[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    if (category) params = params.set('category', category);
    if (sortBy) params = params.set('sortBy', sortBy);
    return this.http.get<PasswordEntry[]>(`${this.apiUrl}/passwords`, { params });
  }

  create(data: CreatePasswordEntry): Observable<PasswordEntry> {
    return this.http.post<PasswordEntry>(`${this.apiUrl}/passwords`, data);
  }

  getDetail(id: number): Observable<PasswordEntryDetail> {
    return this.http.get<PasswordEntryDetail>(`${this.apiUrl}/passwords/${id}`);
  }

  update(id: number, data: Partial<CreatePasswordEntry>): Observable<PasswordEntry> {
    return this.http.put<PasswordEntry>(`${this.apiUrl}/passwords/${id}`, data);
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/passwords/${id}`);
  }

  getFavorites(): Observable<PasswordEntry[]> {
    return this.http.get<PasswordEntry[]>(`${this.apiUrl}/passwords/favorites`);
  }

  toggleFavorite(id: number, isFavorite: boolean): Observable<PasswordEntry> {
    return this.http.patch<PasswordEntry>(`${this.apiUrl}/passwords/${id}/favorite`, { isFavorite });
  }

  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.apiUrl}/passwords/dashboard`);
  }

  getSecurityAudit(): Observable<SecurityAuditReport> {
    return this.http.get<SecurityAuditReport>(`${this.apiUrl}/passwords/security-audit`);
  }

  generatePassword(data: GenerateRequest): Observable<GeneratedPassword> {
    return this.http.post<GeneratedPassword>(`${this.apiUrl}/generator/generate`, data);
  }

  generateMultiple(data: GenerateRequest, count: number = 5): Observable<GeneratedPassword[]> {
    return this.http.post<GeneratedPassword[]>(
      `${this.apiUrl}/generator/generate-multiple?count=${count}`, data
    );
  }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginRespuesta } from '../models/extras.model';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private apiUrl = environment.apiUrl + '/auth';

  constructor(private http: HttpClient) {}

  /** Paso 1. Si la cuenta tiene verificación en dos pasos responde { mfaRequired, mfaToken }. */
  login(data: { username: string; password: string }): Observable<LoginRespuesta> {
    return this.http.post<LoginRespuesta>(`${this.apiUrl}/login`, data);
  }

  /** Paso 2: código de 6 dígitos de la app autenticadora. */
  loginMfa(mfaToken: string, codigo: string): Observable<LoginRespuesta> {
    return this.http.post<LoginRespuesta>(`${this.apiUrl}/mfa`, { mfaToken, codigo });
  }

  saveToken(token: string): void {
    localStorage.setItem('token', token);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  logout(): void {
    localStorage.removeItem('token');
  }

  private payload(): any {
    const token = this.getToken();
    if (!token) return null;
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return null;
    }
  }

  getUsername(): string {
    return this.payload()?.sub ?? 'Usuario';
  }

  /** ADMIN, ABOGADO o SECRETARIA (los tokens antiguos sin rol se tratan como SECRETARIA). */
  getRole(): string {
    const r = this.payload()?.role;
    return !r || r === 'USER' ? 'SECRETARIA' : r;
  }

  esAdmin(): boolean {
    return this.getRole() === 'ADMIN';
  }

  /** Administrador o abogado: ven honorarios, usan la IA y pueden eliminar. */
  esAdminOAbogado(): boolean {
    const r = this.getRole();
    return r === 'ADMIN' || r === 'ABOGADO';
  }

  /** true si hay token y todavía no venció (lee el "exp" del JWT). */
  isLoggedIn(): boolean {
    const payload = this.payload();
    return !!payload && payload.exp * 1000 > Date.now();
  }
}

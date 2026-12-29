import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Cuenta } from '../models/extras.model';

@Injectable({ providedIn: 'root' })
export class CuentaService {

  private api = `${environment.apiUrl}/cuenta`;

  constructor(private http: HttpClient) {}

  ver(): Observable<Cuenta> {
    return this.http.get<Cuenta>(this.api);
  }

  guardarEmail(email: string): Observable<Cuenta> {
    return this.http.put<Cuenta>(`${this.api}/email`, { email });
  }

  cambiarClave(actual: string, nueva: string): Observable<void> {
    return this.http.put<void>(`${this.api}/password`, { actual, nueva });
  }

  prepararMfa(): Observable<{ secreto: string; otpauthUrl: string }> {
    return this.http.post<{ secreto: string; otpauthUrl: string }>(`${this.api}/mfa/preparar`, {});
  }

  activarMfa(codigo: string): Observable<Cuenta> {
    return this.http.post<Cuenta>(`${this.api}/mfa/activar`, { codigo });
  }

  desactivarMfa(password: string, codigo: string): Observable<Cuenta> {
    return this.http.post<Cuenta>(`${this.api}/mfa/desactivar`, { password, codigo });
  }
}

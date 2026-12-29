import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Usuario } from '../models/actividad.model';

export interface EstadoRecordatorios {
  habilitado: boolean;
  correoConfigurado: boolean;
  dias: number;
  hora: number;
}

@Injectable({ providedIn: 'root' })
export class UsuarioService {

  private api = `${environment.apiUrl}/usuarios`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.api);
  }

  crear(data: { username: string; password: string; role: string; email: string | null }): Observable<Usuario> {
    return this.http.post<Usuario>(this.api, data);
  }

  actualizar(id: number, data: { role: string; email: string | null }): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.api}/${id}`, data);
  }

  cambiarClave(id: number, password: string): Observable<void> {
    return this.http.put<void>(`${this.api}/${id}/password`, { password });
  }

  quitarMfa(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}/mfa`);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }

  descargarRespaldo(): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/backup`, { responseType: 'blob' });
  }

  estadoRecordatorios(): Observable<EstadoRecordatorios> {
    return this.http.get<EstadoRecordatorios>(`${environment.apiUrl}/recordatorios/estado`);
  }

  pruebaRecordatorio(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${environment.apiUrl}/recordatorios/prueba`, {});
  }
}

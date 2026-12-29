import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { Caso, CasoPayload } from 'models/caso.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CasoService {

  private apiUrl = `${environment.apiUrl}/casos`;

  private notificacionSubject = new Subject<void>();
  notificacion$ = this.notificacionSubject.asObservable();

  constructor(private http: HttpClient) {}

  notificarCambio(): void {
    this.notificacionSubject.next();
  }

  listar(): Observable<Caso[]> {
    return this.http.get<Caso[]>(this.apiUrl);
  }

  obtener(id: number): Observable<Caso> {
    return this.http.get<Caso>(`${this.apiUrl}/${id}`);
  }

  crear(caso: CasoPayload): Observable<Caso> {
    return this.http.post<Caso>(this.apiUrl, caso);
  }

  actualizar(id: number, caso: CasoPayload): Observable<Caso> {
    return this.http.put<Caso>(`${this.apiUrl}/${id}`, caso);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  obtenerFechas(): Observable<Caso[]> {
    return this.http.get<Caso[]>(`${this.apiUrl}/fechas`);
  }

  resumen(): Observable<{ activos: number; proceso: number; finalizados: number }> {
    return this.http.get<{ activos: number; proceso: number; finalizados: number }>(`${this.apiUrl}/resumen`);
  }

  obtenerPorEstado(estado: string): Observable<Caso[]> {
    return this.http.get<Caso[]>(`${this.apiUrl}/estado/${estado}`);
  }
}

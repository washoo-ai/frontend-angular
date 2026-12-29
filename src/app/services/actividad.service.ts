import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Actividad, Pendientes } from '../models/actividad.model';

@Injectable({ providedIn: 'root' })
export class ActividadService {

  private api = environment.apiUrl;

  constructor(private http: HttpClient) {}

  /** Cambios de otros usuarios que aún no has visto. */
  pendientes(): Observable<Pendientes> {
    return this.http.get<Pendientes>(`${this.api}/actividad/pendientes`);
  }

  marcarVisto(hastaId: number): Observable<void> {
    return this.http.post<void>(`${this.api}/actividad/visto`, { hastaId });
  }

  porCaso(casoId: number): Observable<Actividad[]> {
    return this.http.get<Actividad[]>(`${this.api}/actividad/caso/${casoId}`);
  }

  /** Alertas de vencimiento que este usuario ya vio. */
  vistas(): Observable<string[]> {
    return this.http.get<string[]>(`${this.api}/notificaciones/vistas`);
  }

  marcarVistas(claves: string[]): Observable<void> {
    return this.http.post<void>(`${this.api}/notificaciones/vistas`, claves);
  }
}

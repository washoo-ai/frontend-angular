import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { IaRespuesta } from '../models/extras.model';

@Injectable({ providedIn: 'root' })
export class IaService {

  private api = `${environment.apiUrl}/ia`;

  constructor(private http: HttpClient) {}

  estado(): Observable<{ disponible: boolean }> {
    return this.http.get<{ disponible: boolean }>(`${this.api}/estado`);
  }

  resumen(casoId: number): Observable<IaRespuesta> {
    return this.http.post<IaRespuesta>(`${this.api}/casos/${casoId}/resumen`, {});
  }

  borrador(casoId: number, instrucciones: string): Observable<IaRespuesta> {
    return this.http.post<IaRespuesta>(`${this.api}/casos/${casoId}/borrador`, { instrucciones });
  }
}

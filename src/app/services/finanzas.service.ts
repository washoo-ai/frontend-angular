import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Finanzas, PagoPayload } from '../models/extras.model';

@Injectable({ providedIn: 'root' })
export class FinanzasService {

  private api = environment.apiUrl;

  constructor(private http: HttpClient) {}

  resumen(casoId: number): Observable<Finanzas> {
    return this.http.get<Finanzas>(`${this.api}/casos/${casoId}/finanzas`);
  }

  fijarHonorarios(casoId: number, honorariosPactados: number | null): Observable<Finanzas> {
    return this.http.put<Finanzas>(`${this.api}/casos/${casoId}/honorarios`, { honorariosPactados });
  }

  registrar(casoId: number, pago: PagoPayload): Observable<Finanzas> {
    return this.http.post<Finanzas>(`${this.api}/casos/${casoId}/pagos`, pago);
  }

  eliminar(pagoId: number): Observable<Finanzas> {
    return this.http.delete<Finanzas>(`${this.api}/pagos/${pagoId}`);
  }
}

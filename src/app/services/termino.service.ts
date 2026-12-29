import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { FeriadoItem, Termino } from '../models/extras.model';

@Injectable({ providedIn: 'root' })
export class TerminoService {

  private api = environment.apiUrl;

  constructor(private http: HttpClient) {}

  calcular(inicio: string, dias: number, tipo: string, prorroga: boolean): Observable<Termino> {
    const params = new HttpParams()
      .set('inicio', inicio)
      .set('dias', dias)
      .set('tipo', tipo)
      .set('prorroga', prorroga);
    return this.http.get<Termino>(`${this.api}/terminos/calcular`, { params });
  }

  feriados(anio: number): Observable<FeriadoItem[]> {
    return this.http.get<FeriadoItem[]>(`${this.api}/feriados`, { params: new HttpParams().set('anio', anio) });
  }

  agregarFeriado(fecha: string, descripcion: string): Observable<FeriadoItem> {
    return this.http.post<FeriadoItem>(`${this.api}/feriados`, { fecha, descripcion });
  }

  eliminarFeriado(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/feriados/${id}`);
  }
}

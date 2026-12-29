import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AbogadoService {

  constructor(private http: HttpClient) {}

  /** Usuarios que pueden ser "abogado responsable" (administradores y abogados). */
  listar(): Observable<string[]> {
    return this.http.get<string[]>(`${environment.apiUrl}/abogados`);
  }
}

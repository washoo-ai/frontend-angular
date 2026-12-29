import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DocumentoResumen } from '../models/extras.model';

@Injectable({ providedIn: 'root' })
export class DocumentoService {

  private api = environment.apiUrl;

  constructor(private http: HttpClient) {}

  listar(casoId: number): Observable<DocumentoResumen[]> {
    return this.http.get<DocumentoResumen[]>(`${this.api}/casos/${casoId}/documentos`);
  }

  subir(casoId: number, archivo: File): Observable<DocumentoResumen> {
    const datos = new FormData();
    datos.append('archivo', archivo, archivo.name);
    return this.http.post<DocumentoResumen>(`${this.api}/casos/${casoId}/documentos`, datos);
  }

  descargar(id: number): Observable<Blob> {
    return this.http.get(`${this.api}/documentos/${id}/descargar`, { responseType: 'blob' });
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/documentos/${id}`);
  }
}

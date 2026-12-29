import { Injectable } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';
import { Actividad } from '../models/actividad.model';

@Injectable({ providedIn: 'root' })
export class NotificacionService {

  // Alertas de vencimiento (las calcula el layout y las muestra el inicio)
  private notificacionesSubject = new BehaviorSubject<any[]>([]);
  notificaciones$ = this.notificacionesSubject.asObservable();

  setNotificaciones(notificaciones: any[]): void {
    this.notificacionesSubject.next(notificaciones);
  }

  // Alguien del equipo hizo cambios: las pantallas abiertas deben refrescar sus datos
  private cambiosRemotosSubject = new Subject<Actividad[]>();
  cambiosRemotos$ = this.cambiosRemotosSubject.asObservable();

  // Cambió algún dato (local o remoto): inicio y listas recargan
  private datosCambiaronSubject = new Subject<void>();
  datosCambiaron$ = this.datosCambiaronSubject.asObservable();

  // Una pantalla pide al layout que recargue casos/eventos (ej. se creó un evento)
  private refrescoSubject = new Subject<void>();
  refresco$ = this.refrescoSubject.asObservable();

  emitirCambiosRemotos(items: Actividad[]): void {
    this.cambiosRemotosSubject.next(items);
    this.datosCambiaronSubject.next();
  }

  avisarDatosCambiaron(): void {
    this.datosCambiaronSubject.next();
  }

  solicitarRefresco(): void {
    this.refrescoSubject.next();
  }
}

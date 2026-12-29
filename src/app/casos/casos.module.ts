import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CasoListComponent } from './casos-list/casos-list.component';
import { CasoFormComponent } from './caso-form/caso-form.component';
import { CasosRoutingModule } from './casos-routing.module';

@NgModule({
  declarations: [
    CasoListComponent,
    CasoFormComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    CasosRoutingModule
  ]
})
export class CasosModule { }

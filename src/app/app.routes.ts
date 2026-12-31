import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'JEFadel' },
  { path: 'umland', loadChildren: () => import('./umland/umland.routes').then((m) => m.UMLAND_ROUTES) },
];

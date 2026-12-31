import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import {
  Backpack, ChevronLeft, ChevronRight, CircleDollarSign, House, Lightbulb, LUCIDE_ICONS, LucideIconProvider,
  Link2, MapPinned, MessageCircleMore, Minus, Pencil, Play, Plus, RotateCcw, Send, Sparkles, SquareCheck, Store,
  Trash2, TriangleAlert, Volume2, X, BookCheck,
} from 'lucide-angular';
import { GameService } from './services/game.service';
import { UmlandComponent } from './umland.component';
import { StartComponent } from './pages/start.component';
import { MapComponent } from './pages/map.component';
import { PhaseComponent } from './pages/phase.component';
import { CreditsComponent } from './pages/credits.component';
import { GameOverComponent } from './pages/game-over.component';

const hasPlayer: CanActivateFn = () =>
  inject(GameService).save() ? true : inject(Router).createUrlTree(['/umland']);

export const UMLAND_ROUTES: Routes = [
  {
    path: '',
    component: UmlandComponent,
    title: 'UMLand | JEFadel',
    providers: [
      {
        provide: LUCIDE_ICONS,
        multi: true,
        useValue: new LucideIconProvider({
          Backpack, BookCheck, ChevronLeft, ChevronRight, CircleDollarSign, House, Lightbulb, Link2, MapPinned,
          MessageCircleMore, Minus, Pencil, Play, Plus, RotateCcw, Send, Sparkles, SquareCheck, Store, Trash2,
          TriangleAlert, Volume2, X,
        }),
      },
    ],
    children: [
      { path: '', component: StartComponent },
      { path: 'mapa', component: MapComponent, canActivate: [hasPlayer] },
      { path: 'fase/:id', component: PhaseComponent, canActivate: [hasPlayer] },
      { path: 'creditos', component: CreditsComponent },
      { path: 'fim-de-jogo', component: GameOverComponent, canActivate: [hasPlayer] },
      { path: '**', redirectTo: '' },
    ],
  },
];

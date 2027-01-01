import { Component, computed, inject, output, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { ITEMS, Item, ItemKey, avatarUrl } from '../data/story';
import { GameService } from '../services/game.service';
import { ToastService } from '../services/toast.service';

/** Barra do topo, com loja e mochila. */
@Component({
  selector: 'app-game-header',
  imports: [LucideAngularModule, RouterLink],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  /** Itens só têm efeito dentro de uma fase. */
  readonly canUseItems = input(false);
  readonly exitLabel = input.required<string>();
  readonly exit = output<void>();
  readonly itemUsed = output<ItemKey>();

  protected readonly game = inject(GameService);
  private readonly toasts = inject(ToastService);
  protected readonly items = ITEMS;
  protected readonly avatarUrl = avatarUrl;
  readonly open = signal<'store' | 'backpack' | 'pause' | null>(null);
  protected readonly owned = computed(() =>
    ITEMS.map((item) => ({ ...item, quantity: this.game.save()?.inventory[item.key] ?? 0 })).filter(
      (item) => item.quantity > 0,
    ),
  );

  protected buy(item: Item): void {
    if (this.game.buy(item.key, item.price)) {
      this.toasts.show('success', `${item.title} foi para a sua mochila.`);
    } else {
      this.toasts.show('error', 'Moedas insuficientes para comprar este item.');
    }
  }

  protected use(item: Item): void {
    if (this.game.useItem(item.key)) {
      this.open.set(null);
      this.itemUsed.emit(item.key);
    }
  }
}

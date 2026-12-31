import { Injectable, signal } from '@angular/core';

export interface Toast {
  type: 'success' | 'error';
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toast = signal<Toast | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  show(type: Toast['type'], message: string): void {
    clearTimeout(this.timer);
    this.toast.set({ type, message });
    this.timer = setTimeout(() => this.toast.set(null), 4000);
  }
}

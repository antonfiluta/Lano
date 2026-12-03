import { Component, inject, signal } from '@angular/core';
import { AuthStore } from '@core/stores/auth.store';
import {
  DANGER_BUTTON,
  FIELD_CLASS,
  SECONDARY_BUTTON,
} from '@features/settings/utils/settings.styles';
import { DialogModule } from 'primeng/dialog';

@Component({
  selector: 'app-danger-zone',
  imports: [DialogModule],
  templateUrl: './danger-zone.html',
  styleUrl: './danger-zone.css',
  host: {
    class:
      'block rounded-xl border border-red-200/70 bg-white/70 p-5 shadow-sm backdrop-blur-sm dark:border-red-900/40 dark:bg-surface-900/70',
  },
})
export class DangerZone {
  private readonly auth = inject(AuthStore);

  protected readonly open = signal(false);
  protected readonly password = signal('');
  protected readonly isDeleting = signal(false);
  protected readonly blockingBoards = signal<string[]>([]);

  protected readonly fieldClass = FIELD_CLASS;
  protected readonly secondaryButton = SECONDARY_BUTTON;
  protected readonly dangerButton = DANGER_BUTTON;

  protected reset(): void {
    this.password.set('');
    this.blockingBoards.set([]);
  }

  protected async confirmDelete(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.password() || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.blockingBoards.set([]);

    const result = await this.auth.deleteAccount(this.password());

    this.isDeleting.set(false);
    // On success the store signs us out and leaves this page. Otherwise show why not.
    if (!result.ok) this.blockingBoards.set(result.boards);
  }
}

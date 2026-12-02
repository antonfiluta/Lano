import { Component, computed, inject, input } from '@angular/core';
import { NotificationsService } from '@core/services/notifications.service';
import { BoardStore } from '@core/stores/board.store';
import { SafeAction } from '@features/board-tasks/models/tasks.models';
import { can } from '@features/board-tasks/utils/board-permissions';
import { BoardViewModel } from '@features/boards-overview/models/board.models';
import { PrimeButton } from '@shared/ui/prime-button/prime-button';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { PopoverModule } from 'primeng/popover';

@Component({
  selector: 'app-board-header-options',
  imports: [PopoverModule, ButtonModule, ConfirmDialogModule, PrimeButton],
  providers: [ConfirmationService],
  templateUrl: './board-header-options.html',
  styleUrl: './board-header-options.css',
})
export class BoardHeaderOptions {
  public readonly board = input.required<BoardViewModel>();

  private readonly boardStore = inject(BoardStore);
  private readonly notify = inject(NotificationsService);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly isFavorite = computed(() => this.board().isFavorite);
  protected readonly canDelete = computed(() =>
    can(this.board().role, 'board:delete'),
  );

  protected readonly safeActions: SafeAction[] = [
    {
      action: () => this.copyLink(),
      icon: 'link',
      title: 'Copy link',
    },
  ];

  protected toggleFavorite(): void {
    void this.boardStore.setFavorite(this.board().id, !this.board().isFavorite);
  }

  protected confirmDelete(): void {
    this.confirmation.confirm({
      header: 'Move to trash',
      message: `Move "${this.board().title}" to trash? All members will lose access. There is no restore button in the app yet.`,
      icon: 'pi pi-exclamation-triangle',
      rejectButtonProps: { label: 'Cancel', severity: 'secondary' },
      acceptButtonProps: { label: 'Move to trash', severity: 'danger' },
      accept: () => {
        void this.boardStore.deleteBoard(this.board().id);
      },
    });
  }

  private copyLink(): void {
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => {
        this.notify.info({ detail: 'Link copied successfully' });
      })
      .catch(() => {
        this.notify.error({ detail: 'Could not copy link' });
      });
  }
}

import { Component, computed, inject, input } from '@angular/core';
import { BoardHeaderDetails } from '../board-header-details/board-header-details';
import { BoardHeaderNav } from '../board-header-nav/board-header-nav';
import { BoardHeaderActions } from '../board-header-actions/board-header-actions';
import { BoardViewModel } from '@features/boards/models/board.models';
import { BoardMembers } from '../board-members/board-members';
import { BoardStore } from '@core/stores/board.store';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { can } from '@features/tasks/utils/board-permissions';
import { BoardHeaderOptions } from '../board-header-options/board-header-options';

@Component({
  selector: 'app-board-header',
  standalone: true,
  imports: [
    BoardHeaderDetails,
    BoardHeaderNav,
    BoardHeaderActions,
    BoardMembers,
    ConfirmDialogModule,
    BoardHeaderOptions,
  ],
  providers: [ConfirmationService],
  templateUrl: './board-header.html',
  styleUrl: './board-header.css',
})
export class BoardHeader {
  private readonly boardStore = inject(BoardStore);
  private readonly confirmation = inject(ConfirmationService);

  public readonly board = input.required<BoardViewModel>();

  protected readonly canDelete = computed(() =>
    can(this.board().role, 'board:delete'),
  );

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
}

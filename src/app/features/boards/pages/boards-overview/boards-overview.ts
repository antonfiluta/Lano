import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BoardStore } from '@core/stores/board.store';
import { STAT_CARDS } from '@features/boards/utils/board.constants';
import { SkeletonModule } from 'primeng/skeleton';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BoardViewModel } from '@features/boards/models/board.models';
import { FavoriteButton } from '@shared/ui/favorite-button/favorite-button';

@Component({
  selector: 'app-board-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    SkeletonModule,
    ReactiveFormsModule,
    FavoriteButton,
  ],
  templateUrl: './boards-overview.html',
  styleUrls: ['./boards-overview.css'],
})
export class BoardsOverview implements OnInit {
  private boardStore = inject(BoardStore);
  private destroyRef = inject(DestroyRef);

  protected searchControl = new FormControl('');

  protected statValues = this.boardStore.stats;
  protected isStoreLoading = this.boardStore.isLoading;
  protected filteredBoards = this.boardStore.filteredBoards;

  protected statCards = STAT_CARDS;

  protected addBoard(): void {
    this.boardStore.addBoard();
  }

  protected toggleFavorite(board: BoardViewModel): void {
    void this.boardStore.setFavorite(board.id, !board.isFavorite);
  }

  ngOnInit(): void {
    this.boardStore.fetchDashboard();

    this.searchControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((term) => {
        this.boardStore.searchBoard(term || '');
      });
  }
}

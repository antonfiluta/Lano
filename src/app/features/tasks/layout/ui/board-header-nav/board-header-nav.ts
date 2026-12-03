import { Component, input, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BOARD_VIEWS } from '@features/tasks/utils/board-layout.constants';
import { TaskStore } from '@core/stores/task.store';

@Component({
  selector: 'app-board-header-nav',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './board-header-nav.html',
  styleUrl: './board-header-nav.css',
})
export class BoardHeaderNav {
  public readonly boardId = input.required<string>();
  protected readonly hiddenCount = inject(TaskStore).hiddenCount;

  protected boardViews = BOARD_VIEWS;
}

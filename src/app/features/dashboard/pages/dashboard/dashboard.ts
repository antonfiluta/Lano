import { Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '@core/stores/auth.store';
import { BoardStore } from '@core/stores/board.store';
import { DashboardStore } from '@core/stores/dashboard.store';
import { STAT_CARDS } from '@features/boards/utils/board.constants';
import { ActivityChart } from '@features/dashboard/ui/activity-chart/activity-chart';
import { DistributionCharts } from '@features/dashboard/ui/distribution-charts/distribution-charts';
import { FocusList } from '@features/dashboard/ui/focus-list/focus-list';
import { ProgressTiles } from '@features/dashboard/ui/progress-tiles/progress-tiles';
import { QuickAdd } from '@features/dashboard/ui/quick-add/quick-add';
import { WorkloadChart } from '@features/dashboard/ui/workload-chart/workload-chart';
import { SkeletonModule } from 'primeng/skeleton';

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    SkeletonModule,
    QuickAdd,
    ActivityChart,
    ProgressTiles,
    DistributionCharts,
    FocusList,
    WorkloadChart,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private readonly boardStore = inject(BoardStore);
  private readonly dashboardStore = inject(DashboardStore);

  protected readonly displayName = inject(AuthStore).displayName;
  protected readonly statCards = STAT_CARDS;
  protected readonly statValues = this.boardStore.stats;

  protected readonly favoriteBoards = computed(() =>
    this.boardStore.orderedBoards().filter((board) => board.isFavorite),
  );

  ngOnInit(): void {
    // Fresh numbers every time the page opens (tasks may have changed on a board)
    void this.boardStore.load();
    void this.dashboardStore.load();
  }
}

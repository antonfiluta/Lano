import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '@env/environment';
import { DashboardResponse } from '@features/boards-overview/models/board.models';

@Service()
export class DashboardRepository {
  private readonly http = inject(HttpClient);

  public getStats(today: string) {
    return this.http.get<DashboardResponse>(
      `${environment.apiUrl}/dashboard/stats`,
      {
        params: { today },
      },
    );
  }
}

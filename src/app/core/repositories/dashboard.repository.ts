import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '@env/environment';
import { DashboardResponse } from '@features/boards/models/board.models';
import {
  Focus,
  Insights,
  WorkloadRow,
} from '@features/dashboard/models/dashboard.models';

@Service()
export class DashboardRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/dashboard`;

  public getStats(today: string) {
    return this.http.get<DashboardResponse>(`${this.baseUrl}/stats`, {
      params: { today },
    });
  }

  public getInsights(today: string, timeZone: string) {
    return this.http.get<Insights>(`${this.baseUrl}/insights`, {
      params: { today, timeZone },
    });
  }

  public getFocus(today: string) {
    return this.http.get<Focus>(`${this.baseUrl}/focus`, { params: { today } });
  }

  public getWorkload(boardId: string, today: string) {
    return this.http.get<WorkloadRow[]>(
      `${this.baseUrl}/boards/${boardId}/workload`,
      {
        params: { today },
      },
    );
  }
}

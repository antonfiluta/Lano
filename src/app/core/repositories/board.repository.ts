import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '@env/environment';
import {
  Board,
  BoardUpdates,
  CreateBoardPayload,
} from '@features/boards-overview/models/board.models';

@Service()
export class BoardRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/boards`;

  public addBoard(payload: CreateBoardPayload) {
    return this.http.post<Board>(this.baseUrl, payload);
  }

  public updateBoard(boardId: string, updates: BoardUpdates) {
    return this.http.patch<Board>(`${this.baseUrl}/${boardId}`, updates);
  }

  public deleteBoard(boardId: string) {
    return this.http.delete<void>(`${this.baseUrl}/${boardId}`);
  }

  public setFavorite(boardId: string, isFavorite: boolean) {
    return this.http.patch<{ isFavorite: boolean }>(
      `${this.baseUrl}/${boardId}/favorite`,
      {
        isFavorite,
      },
    );
  }
}

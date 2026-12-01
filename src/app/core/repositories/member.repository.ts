import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '@env/environment';
import {
  AssignableRole,
  BoardMember,
} from '@features/board-tasks/models/members.models';
import { BoardRole } from '@features/boards-overview/models/board.models';

@Service()
export class MemberRepository {
  private readonly http = inject(HttpClient);

  private url(boardId: string): string {
    return `${environment.apiUrl}/boards/${boardId}`;
  }

  public getMembers(boardId: string) {
    return this.http.get<BoardMember[]>(`${this.url(boardId)}/members`);
  }

  public invite(boardId: string, email: string) {
    return this.http.post<BoardMember>(`${this.url(boardId)}/members`, {
      email,
    });
  }

  public changeRole(boardId: string, userId: string, role: AssignableRole) {
    return this.http.patch<{ userId: string; role: BoardRole }>(
      `${this.url(boardId)}/members/${userId}/role`,
      { role },
    );
  }

  public remove(boardId: string, userId: string) {
    return this.http.delete<void>(`${this.url(boardId)}/members/${userId}`);
  }

  public transferOwnership(boardId: string, userId: string) {
    return this.http.post<void>(`${this.url(boardId)}/transfer-ownership`, {
      userId,
    });
  }
}

import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '@env/environment';
import { TaskComment } from '@features/board-tasks/models/comments.models';

@Service()
export class CommentRepository {
  private readonly http = inject(HttpClient);

  private url(boardId: string, taskId: string): string {
    return `${environment.apiUrl}/boards/${boardId}/tasks/${taskId}/comments`;
  }

  public getComments(boardId: string, taskId: string) {
    return this.http.get<TaskComment[]>(this.url(boardId, taskId));
  }

  public add(boardId: string, taskId: string, content: string) {
    return this.http.post<TaskComment>(this.url(boardId, taskId), { content });
  }

  public update(
    boardId: string,
    taskId: string,
    commentId: string,
    content: string,
  ) {
    return this.http.patch<TaskComment>(
      `${this.url(boardId, taskId)}/${commentId}`,
      { content },
    );
  }

  public remove(boardId: string, taskId: string, commentId: string) {
    return this.http.delete<void>(`${this.url(boardId, taskId)}/${commentId}`);
  }
}

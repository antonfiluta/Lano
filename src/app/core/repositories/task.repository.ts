import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '@env/environment';
import {
  CreateTaskPayload,
  MoveInListPayload,
  MoveTaskPayload,
  Task,
  UpdateTaskPayload,
} from '@features/board-tasks/models/tasks.models';

@Service()
export class TaskRepository {
  private readonly http = inject(HttpClient);

  private url(boardId: string): string {
    return `${environment.apiUrl}/boards/${boardId}/tasks`;
  }

  public getTasks(boardId: string) {
    return this.http.get<Task[]>(this.url(boardId));
  }

  public addTask(boardId: string, payload: CreateTaskPayload) {
    return this.http.post<Task>(this.url(boardId), payload);
  }

  public updateTask(
    boardId: string,
    taskId: string,
    payload: UpdateTaskPayload,
  ) {
    return this.http.patch<Task>(`${this.url(boardId)}/${taskId}`, payload);
  }

  public deleteTask(boardId: string, taskId: string) {
    return this.http.delete<void>(`${this.url(boardId)}/${taskId}`);
  }

  public moveTask(boardId: string, taskId: string, payload: MoveTaskPayload) {
    return this.http.patch<Task>(
      `${this.url(boardId)}/${taskId}/move`,
      payload,
    );
  }

  public setHidden(boardId: string, taskId: string, hidden: boolean) {
    return this.http.patch<Task>(`${this.url(boardId)}/${taskId}/hidden`, {
      hidden,
    });
  }

  public moveInList(
    boardId: string,
    taskId: string,
    payload: MoveInListPayload,
  ) {
    return this.http.patch<Task>(
      `${this.url(boardId)}/${taskId}/move-in-list`,
      payload,
    );
  }
}

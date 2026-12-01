import { inject } from '@angular/core';
import { CommentRepository } from '@core/repositories/comment.repository';
import { ErrorHandler } from '@core/services/error-handler';
import { CommentsState } from '@features/board-tasks/models/comments.models';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

const initialCommentsState: CommentsState = {
  boardId: null,
  taskId: null,
  comments: [],
  isLoading: false,
  isSaving: false,
  error: false,
};

// No providedIn: every component that lists it in `providers` gets its OWN store,
// and the store is destroyed with the component. No stale comments of another task.
export const CommentsStore = signalStore(
  withState(initialCommentsState),
  withMethods(
    (
      store,
      repo = inject(CommentRepository),
      errorHandler = inject(ErrorHandler),
    ) => {
      const ids = () => {
        const boardId = store.boardId();
        const taskId = store.taskId();
        if (!boardId || !taskId) throw new Error('Comments are not loaded');
        return { boardId, taskId };
      };

      const load = async (boardId: string, taskId: string): Promise<void> => {
        patchState(store, {
          boardId,
          taskId,
          comments: [],
          isLoading: true,
          error: false,
        });
        try {
          const comments = await firstValueFrom(
            repo.getComments(boardId, taskId),
          );
          patchState(store, { comments, isLoading: false });
        } catch (error) {
          errorHandler.handle(error, 'CommentsStore.load');
          patchState(store, { error: true, isLoading: false });
        }
      };

      const save = async (
        action: () => Promise<void>,
        context: string,
      ): Promise<boolean> => {
        patchState(store, { isSaving: true });
        try {
          await action();
          return true;
        } catch (error) {
          errorHandler.handle(error, context);
          return false;
        } finally {
          patchState(store, { isSaving: false });
        }
      };

      const add = (content: string) =>
        save(async () => {
          const { boardId, taskId } = ids();
          const comment = await firstValueFrom(
            repo.add(boardId, taskId, content),
          );
          patchState(store, (state) => ({
            comments: [...state.comments, comment],
          }));
        }, 'CommentsStore.add');

      const edit = (commentId: string, content: string) =>
        save(async () => {
          const { boardId, taskId } = ids();
          const saved = await firstValueFrom(
            repo.update(boardId, taskId, commentId, content),
          );
          patchState(store, (state) => ({
            comments: state.comments.map((comment) =>
              comment.id === commentId ? saved : comment,
            ),
          }));
        }, 'CommentsStore.edit');

      const remove = (commentId: string) =>
        save(async () => {
          const { boardId, taskId } = ids();
          await firstValueFrom(repo.remove(boardId, taskId, commentId));
          patchState(store, (state) => ({
            comments: state.comments.filter(
              (comment) => comment.id !== commentId,
            ),
          }));
        }, 'CommentsStore.remove');

      return { load, add, edit, remove };
    },
  ),
);

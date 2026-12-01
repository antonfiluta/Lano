import { computed, inject } from '@angular/core';
import { TaskRepository } from '@core/repositories/task.repository';
import { ErrorHandler } from '@core/services/error-handler';
import {
  CreateTaskPayload,
  MoveTaskPayload,
  SortOptions,
  SortType,
  Task,
  TasksState,
  TaskStatus,
  UpdateTaskPayload,
} from '@features/board-tasks/models/tasks.models';
import { compareValues } from '@features/board-tasks/utils/task.compare';
import { computeKanbanPosition } from '@features/board-tasks/utils/task-position';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

const initialTasksState: TasksState = {
  boardId: null,
  tasks: [],
  filters: [],
  sortBy: 'position',
  sortType: 'asc',
  isLoading: false,
  error: false,
};

export const TaskStore = signalStore(
  { providedIn: 'root' },
  withState(initialTasksState),
  withComputed((store) => {
    const sortedTasks = computed(() => {
      const sortBy = store.sortBy();
      const multiplier = store.sortType() === 'asc' ? 1 : -1;

      return [...store.tasks()].sort(
        (taskA, taskB) => compareValues(taskA, taskB, sortBy) * multiplier,
      );
    });

    const kanbanTasks = computed(() => {
      const grouped: Record<TaskStatus, Task[]> = {
        'to-do': [],
        'in-progress': [],
        completed: [],
      };
      for (const task of sortedTasks()) {
        grouped[task.status].push(task);
      }
      return grouped;
    });

    const canReorder = computed(
      () =>
        store.sortBy() === 'position' &&
        store.sortType() === 'asc' &&
        store.filters().length === 0,
    );

    return { sortedTasks, kanbanTasks, canReorder };
  }),
  withMethods(
    (
      store,
      taskRepo = inject(TaskRepository),
      errorHandler = inject(ErrorHandler),
    ) => {
      const withLoading = async (fn: () => Promise<Partial<TasksState>>) => {
        patchState(store, { isLoading: true, error: false });

        try {
          const data = await fn();
          patchState(store, { ...data, isLoading: false });
        } catch (error) {
          errorHandler.handle(error, 'TaskStore');
          patchState(store, { error: true, isLoading: false });
        }
      };

      const requireBoardId = (): string => {
        const boardId = store.boardId();
        if (!boardId) throw new Error('No board is loaded');
        return boardId;
      };

      const replaceTask = (task: Task): void => {
        patchState(store, (state) => ({
          tasks: state.tasks.map((item) => (item.id === task.id ? task : item)),
        }));
      };

      const fetchTasks = async (
        boardId: string,
      ): Promise<Partial<TasksState>> => {
        const tasks = await firstValueFrom(taskRepo.getTasks(boardId));
        return store.boardId() === boardId ? { tasks } : {};
      };

      const loadTasks = (boardId: string) => {
        patchState(store, { boardId, tasks: [] });
        return withLoading(() => fetchTasks(boardId));
      };

      const addTask = (boardId: string, payload: CreateTaskPayload) =>
        withLoading(async () => {
          const task = await firstValueFrom(taskRepo.addTask(boardId, payload));
          return store.boardId() === boardId
            ? { tasks: [...store.tasks(), task] }
            : {};
        });

      const deleteTask = (taskId: string) =>
        withLoading(async () => {
          await firstValueFrom(taskRepo.deleteTask(requireBoardId(), taskId));
          return { tasks: store.tasks().filter((task) => task.id !== taskId) };
        });

      const moveTask = async (
        taskId: string,
        move: MoveTaskPayload,
      ): Promise<void> => {
        const boardId = store.boardId();
        const original = store.tasks().find((task) => task.id === taskId);
        if (!boardId || !original) return;

        const positionOf = (id: string | null) =>
          store.tasks().find((task) => task.id === id)?.kanbanPosition ?? null;
        const optimisticPosition = computeKanbanPosition(
          positionOf(move.afterTaskId),
          positionOf(move.beforeTaskId),
        );

        const statusChanged = move.status !== original.status;
        replaceTask({
          ...original,
          status: move.status,
          kanbanPosition: optimisticPosition,
          completedAt: statusChanged
            ? move.status === 'completed'
              ? new Date().toISOString()
              : null
            : original.completedAt,
          hiddenAt: null,
        });

        try {
          const saved = await firstValueFrom(
            taskRepo.moveTask(boardId, taskId, move),
          );
          if (store.boardId() !== boardId) return;

          replaceTask(saved);

          if (saved.kanbanPosition !== optimisticPosition) {
            await withLoading(() => fetchTasks(boardId));
          }
        } catch (error) {
          replaceTask(original);
          errorHandler.handle(error, 'TaskStore.moveTask');
        }
      };

      const setSortOption = (sortBy: SortOptions) => {
        patchState(store, { sortBy });
      };

      const setSortType = (sortType: SortType) => {
        patchState(store, { sortType });
      };

      const updateTask = async (
        taskId: string,
        payload: UpdateTaskPayload,
      ): Promise<boolean> => {
        const boardId = store.boardId();
        if (!boardId) return false;

        try {
          const saved = await firstValueFrom(
            taskRepo.updateTask(boardId, taskId, payload),
          );
          if (store.boardId() === boardId) replaceTask(saved);
          return true;
        } catch (error) {
          errorHandler.handle(error, 'TaskStore.updateTask');
          return false;
        }
      };

      return {
        loadTasks,
        addTask,
        updateTask,
        moveTask,
        deleteTask,
        setSortOption,
        setSortType,
      };
    },
  ),
);

import { computed, inject } from '@angular/core';
import { TaskRepository } from '@core/repositories/task.repository';
import { AppErrorHandler } from '@core/services/error-handler';
import {
  CreateTaskPayload,
  MoveInListPayload,
  MoveTaskPayload,
  SortOptions,
  SortType,
  Task,
  TaskFilters,
  TaskResponse,
  TasksState,
  TaskStatus,
  UpdateTaskPayload,
} from '@features/tasks/models/tasks.models';
import {
  compareTasks,
  ManualPositionKey,
} from '@features/tasks/utils/task.compare';
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  matchesFilters,
} from '@features/tasks/utils/task-filters';
import { computePosition } from '@features/tasks/utils/task-position';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { addDays, toLocalDateString } from '@shared/utils/date.utils';
import { firstValueFrom } from 'rxjs';

const initialTasksState: TasksState = {
  boardId: null,
  tasks: [],
  filters: EMPTY_FILTERS,
  sortBy: 'position',
  sortType: 'asc',
  selectedTaskId: null,
  isLoading: false,
  error: false,
};

export const TaskStore = signalStore(
  { providedIn: 'root' },
  withState(initialTasksState),
  withComputed((store) => {
    const isFiltered = computed(() => hasActiveFilters(store.filters()));
    const isSearching = computed(() => store.filters().search.trim() !== '');
    const isSorted = computed(
      () => store.sortBy() !== 'position' || store.sortType() !== 'asc',
    );

    // number of active filters in the filter popover (search has its own dot)
    const activeFilterCount = computed(() => {
      const filters = store.filters();
      return (
        (filters.statuses.length > 0 ? 1 : 0) +
        (filters.priorities.length > 0 ? 1 : 0) +
        (filters.assignee !== null ? 1 : 0) +
        (filters.due !== 'any' ? 1 : 0)
      );
    });

    // Hidden tasks stay in the store (the "Hidden" tab needs them), but the
    // kanban, list and calendar work only with the active ones.
    const activeTasks = computed(() =>
      store.tasks().filter((task) => task.hiddenAt === null),
    );
    const hiddenOnly = computed(() =>
      store.tasks().filter((task) => task.hiddenAt !== null),
    );

    const applyFilters = (tasks: Task[]): Task[] => {
      if (!isFiltered()) return tasks;

      const filters = store.filters();
      const today = toLocalDateString();
      const weekEnd = toLocalDateString(addDays(new Date(), 6));
      return tasks.filter((task) =>
        matchesFilters(task, filters, today, weekEnd),
      );
    };

    // In manual order every view uses its own position column.
    const sortTasks = (tasks: Task[], manualKey: ManualPositionKey): Task[] => {
      const sortBy = store.sortBy();
      const direction = store.sortType() === 'asc' ? 1 : -1;
      return [...tasks].sort((a, b) =>
        compareTasks(a, b, sortBy, manualKey, direction),
      );
    };

    const visibleTasks = computed(() => applyFilters(activeTasks()));
    const listTasks = computed(() => sortTasks(visibleTasks(), 'listPosition'));
    const hiddenTasks = computed(() =>
      sortTasks(applyFilters(hiddenOnly()), 'listPosition'),
    );

    const kanbanTasks = computed(() => {
      const grouped: Record<TaskStatus, Task[]> = {
        'to-do': [],
        'in-progress': [],
        completed: [],
      };
      for (const task of sortTasks(visibleTasks(), 'kanbanPosition')) {
        grouped[task.status].push(task);
      }
      return grouped;
    });

    // Drag and drop works only in manual order without filters.
    const canReorder = computed(
      () =>
        store.sortBy() === 'position' &&
        store.sortType() === 'asc' &&
        !isFiltered(),
    );

    // The drawer reads from ALL tasks, so a filter can never close it
    const selectedTask = computed(
      () =>
        store.tasks().find((task) => task.id === store.selectedTaskId()) ??
        null,
    );

    return {
      isFiltered,
      isSearching,
      isSorted,
      activeFilterCount,
      listTasks,
      kanbanTasks,
      hiddenTasks,
      canReorder,
      selectedTask,
      filteredCount: computed(() => visibleTasks().length),
      totalCount: computed(() => activeTasks().length),
      hiddenCount: computed(() => hiddenOnly().length),
    };
  }),
  withMethods(
    (
      store,
      taskRepo = inject(TaskRepository),
      errorHandler = inject(AppErrorHandler),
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

      // Answers of single-task endpoints have no commentCount: we keep the one we already have
      const replaceTask = (task: TaskResponse): void => {
        patchState(store, (state) => ({
          tasks: state.tasks.map((item) =>
            item.id === task.id
              ? { ...task, commentCount: item.commentCount }
              : item,
          ),
        }));
      };

      // The user can open another board while we wait: then the answer is ignored.
      const fetchTasks = async (
        boardId: string,
      ): Promise<Partial<TasksState>> => {
        const tasks = await firstValueFrom(taskRepo.getTasks(boardId));
        return store.boardId() === boardId ? { tasks } : {};
      };

      const loadTasks = (boardId: string) => {
        // never show the tasks, the filters or the open task of the previous board
        patchState(store, {
          boardId,
          tasks: [],
          filters: EMPTY_FILTERS,
          selectedTaskId: null,
        });
        return withLoading(() => fetchTasks(boardId));
      };

      const addTask = async (
        boardId: string,
        payload: CreateTaskPayload,
      ): Promise<Task | null> => {
        patchState(store, { isLoading: true, error: false });
        try {
          const created = await firstValueFrom(
            taskRepo.addTask(boardId, payload),
          );
          const task: Task = { ...created, commentCount: 0 };
          if (store.boardId() === boardId) {
            patchState(store, (state) => ({ tasks: [...state.tasks, task] }));
          }
          return task;
        } catch (error) {
          errorHandler.handle(error, 'TaskStore.addTask');
          patchState(store, { error: true });
          return null;
        } finally {
          patchState(store, { isLoading: false });
        }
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

      const deleteTask = (taskId: string) =>
        withLoading(async () => {
          const boardId = store.boardId();
          if (!boardId) throw new Error('No board is loaded');

          await firstValueFrom(taskRepo.deleteTask(boardId, taskId));
          return { tasks: store.tasks().filter((task) => task.id !== taskId) };
        });

      // The server allows hiding only "to-do" and "completed" tasks
      const setHidden = async (
        taskId: string,
        hidden: boolean,
      ): Promise<boolean> => {
        const boardId = store.boardId();
        if (!boardId) return false;

        try {
          const saved = await firstValueFrom(
            taskRepo.setHidden(boardId, taskId, hidden),
          );
          if (store.boardId() === boardId) replaceTask(saved);
          return true;
        } catch (error) {
          errorHandler.handle(error, 'TaskStore.setHidden');
          return false;
        }
      };

      // Called by the comments of the open task, so the card counter is always right
      const setCommentCount = (taskId: string, commentCount: number): void => {
        patchState(store, (state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId ? { ...task, commentCount } : task,
          ),
        }));
      };

      // Kanban move: can change the status
      const moveTask = async (
        taskId: string,
        move: MoveTaskPayload,
      ): Promise<void> => {
        const boardId = store.boardId();
        const original = store.tasks().find((task) => task.id === taskId);
        if (!boardId || !original) return;

        const positionOf = (id: string | null) =>
          store.tasks().find((task) => task.id === id)?.kanbanPosition ?? null;

        const endOfColumn = (): number => {
          const positions = store
            .tasks()
            .filter(
              (task) =>
                task.status === move.status &&
                task.hiddenAt === null &&
                task.id !== taskId,
            )
            .map((task) => task.kanbanPosition);
          return positions.length > 0 ? Math.max(...positions) + 1 : 1;
        };

        const optimisticPosition =
          move.afterTaskId === null && move.beforeTaskId === null
            ? endOfColumn()
            : computePosition(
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

          // The server renumbered the column (rare). Other tasks changed too, so we reload.
          if (saved.kanbanPosition !== optimisticPosition) {
            await withLoading(() => fetchTasks(boardId));
          }
        } catch (error) {
          replaceTask(original); // rollback
          errorHandler.handle(error, 'TaskStore.moveTask');
        }
      };

      // List move: never changes the status
      const moveInList = async (
        taskId: string,
        move: MoveInListPayload,
      ): Promise<void> => {
        const boardId = store.boardId();
        const original = store.tasks().find((task) => task.id === taskId);
        if (!boardId || !original) return;

        const positionOf = (id: string | null) =>
          store.tasks().find((task) => task.id === id)?.listPosition ?? null;
        const optimisticPosition = computePosition(
          positionOf(move.afterTaskId),
          positionOf(move.beforeTaskId),
        );

        replaceTask({ ...original, listPosition: optimisticPosition });

        try {
          const saved = await firstValueFrom(
            taskRepo.moveInList(boardId, taskId, move),
          );
          if (store.boardId() !== boardId) return;

          replaceTask(saved);

          if (saved.listPosition !== optimisticPosition) {
            await withLoading(() => fetchTasks(boardId));
          }
        } catch (error) {
          replaceTask(original);
          errorHandler.handle(error, 'TaskStore.moveInList');
        }
      };

      const selectTask = (taskId: string | null) => {
        patchState(store, { selectedTaskId: taskId });
      };

      const setFilters = (partial: Partial<TaskFilters>) => {
        patchState(store, (state) => ({
          filters: { ...state.filters, ...partial },
        }));
      };

      const resetFilters = () => {
        patchState(store, { filters: EMPTY_FILTERS });
      };

      const clearFilters = () => {
        patchState(store, (state) => ({
          filters: { ...EMPTY_FILTERS, search: state.filters.search },
        }));
      };

      const resetSort = () => {
        patchState(store, { sortBy: 'position', sortType: 'asc' });
      };

      const setSortOption = (sortBy: SortOptions) => {
        patchState(store, { sortBy });
      };

      const setSortType = (sortType: SortType) => {
        patchState(store, { sortType });
      };

      const toggleSort = (sortBy: SortOptions) => {
        if (store.sortBy() !== sortBy) {
          patchState(store, { sortBy, sortType: 'asc' });
        } else if (store.sortType() === 'asc') {
          patchState(store, { sortType: 'desc' });
        } else {
          patchState(store, { sortBy: 'position', sortType: 'asc' }); // 3rd click
        }
      };

      return {
        loadTasks,
        addTask,
        updateTask,
        deleteTask,
        setHidden,
        setCommentCount,
        moveTask,
        moveInList,
        selectTask,
        setFilters,
        resetFilters,
        clearFilters,
        resetSort,
        setSortOption,
        setSortType,
        toggleSort,
      };
    },
  ),
);

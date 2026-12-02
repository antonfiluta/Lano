import { computed, inject } from '@angular/core';
import { TaskRepository } from '@core/repositories/task.repository';
import { ErrorHandler } from '@core/services/error-handler';
import {
  CreateTaskPayload,
  MoveInListPayload,
  MoveTaskPayload,
  SortOptions,
  SortType,
  Task,
  TaskFilters,
  TasksState,
  TaskStatus,
  UpdateTaskPayload,
} from '@features/board-tasks/models/tasks.models';
import {
  compareTasks,
  ManualPositionKey,
} from '@features/board-tasks/utils/task.compare';
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  matchesFilters,
} from '@features/board-tasks/utils/task-filters';
import { computePosition } from '@features/board-tasks/utils/task-position';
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
    // 1. FILTER (and search)
    const isFiltered = computed(() => hasActiveFilters(store.filters()));

    const visibleTasks = computed(() => {
      if (!isFiltered()) return store.tasks();

      const filters = store.filters();
      const today = toLocalDateString();
      const weekEnd = toLocalDateString(addDays(new Date(), 6));
      return store
        .tasks()
        .filter((task) => matchesFilters(task, filters, today, weekEnd));
    });

    // 2. SORT. In manual order every view uses its own position column.
    const sortTasks = (tasks: Task[], manualKey: ManualPositionKey): Task[] => {
      const sortBy = store.sortBy();
      const direction = store.sortType() === 'asc' ? 1 : -1;
      return [...tasks].sort((a, b) =>
        compareTasks(a, b, sortBy, manualKey, direction),
      );
    };

    // 3. The result for each view
    const listTasks = computed(() => sortTasks(visibleTasks(), 'listPosition'));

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

    // Drag and drop works only in manual order without filters. In any other mode
    // the order on the screen is not the order of the saved positions.
    const canReorder = computed(
      () =>
        store.sortBy() === 'position' &&
        store.sortType() === 'asc' &&
        !isFiltered(),
    );

    // The drawer shows the task from ALL tasks, so a filter cannot close it
    const selectedTask = computed(
      () =>
        store.tasks().find((task) => task.id === store.selectedTaskId()) ??
        null,
    );

    const isSearching = computed(() => store.filters().search.trim() !== '');

    // number of active filters in the filter popover (search has its own badge)
    const activeFilterCount = computed(() => {
      const filters = store.filters();
      return (
        (filters.statuses.length > 0 ? 1 : 0) +
        (filters.priorities.length > 0 ? 1 : 0) +
        (filters.assignee !== null ? 1 : 0) +
        (filters.due !== 'any' ? 1 : 0)
      );
    });

    const isSorted = computed(
      () => store.sortBy() !== 'position' || store.sortType() !== 'asc',
    );

    return {
      isFiltered,
      listTasks,
      kanbanTasks,
      canReorder,
      selectedTask,
      filteredCount: computed(() => visibleTasks().length),
      totalCount: computed(() => store.tasks().length),
      isSearching,
      activeFilterCount,
      isSorted,
    };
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

      const replaceTask = (task: Task): void => {
        patchState(store, (state) => ({
          tasks: state.tasks.map((item) => (item.id === task.id ? task : item)),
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
          const task = await firstValueFrom(taskRepo.addTask(boardId, payload));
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
        const optimisticPosition = computePosition(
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
            await withLoading(() => fetchTasks(boardId)); // the server renumbered the list
          }
        } catch (error) {
          replaceTask(original); // rollback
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

      const clearFilters = () => {
        patchState(store, (state) => ({
          filters: { ...EMPTY_FILTERS, search: state.filters.search },
        }));
      };

      const resetSort = () => {
        patchState(store, { sortBy: 'position', sortType: 'asc' });
      };

      const resetFilters = () => {
        patchState(store, { filters: EMPTY_FILTERS });
      };

      const setSortOption = (sortBy: SortOptions) => {
        patchState(store, { sortBy });
      };

      const setSortType = (sortType: SortType) => {
        patchState(store, { sortType });
      };

      // For clickable column headers: a second click flips the direction
      const toggleSort = (sortBy: SortOptions) => {
        if (store.sortBy() === sortBy) {
          patchState(store, {
            sortType: store.sortType() === 'asc' ? 'desc' : 'asc',
          });
        } else {
          patchState(store, { sortBy, sortType: 'asc' });
        }
      };

      return {
        loadTasks,
        addTask,
        updateTask,
        deleteTask,
        moveTask,
        moveInList,
        selectTask,
        setFilters,
        resetFilters,
        resetSort,
        clearFilters,
        setSortOption,
        setSortType,
        toggleSort,
      };
    },
  ),
);

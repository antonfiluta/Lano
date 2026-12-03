import { TaskPriority, TaskStatus } from '../models/tasks.models';

export const PRIORITY_STRIPE: Record<TaskPriority, string> = {
  low: 'bg-surface-300 dark:bg-surface-600',
  medium: 'bg-amber-400',
  high: 'bg-rose-400',
};

export const PRIORITY_TEXT: Record<TaskPriority, string> = {
  low: 'text-surface-400 dark:text-surface-500',
  medium: 'text-amber-600 dark:text-amber-400',
  high: 'text-rose-600 dark:text-rose-400',
};

export const STATUS_DOT: Record<TaskStatus, string> = {
  'to-do': 'bg-surface-400 dark:bg-surface-500',
  'in-progress': 'bg-blue-500',
  completed: 'bg-emerald-500',
};

export const PRIORITY_CHIP: Record<TaskPriority, string> = {
  low: 'border-surface-300 bg-surface-100 text-surface-700 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200',
  medium:
    'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/50 dark:bg-amber-500/10 dark:text-amber-300',
  high: 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/50 dark:bg-rose-500/10 dark:text-rose-300',
};

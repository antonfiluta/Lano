import { Routes } from '@angular/router';
import { BoardLayout } from '../tasks/layout/board-layout/board-layout';

export const BOARD_ROUTES: Routes = [
  {
    path: '',
    component: BoardLayout,
    children: [
      {
        path: 'kanban',
        title: 'Kanban View',
        loadComponent: () =>
          import('../tasks/pages/kanban-view/kanban-view').then(
            (m) => m.KanbanView,
          ),
      },
      {
        path: 'tasks',
        title: 'All Tasks View',
        loadComponent: () =>
          import('../tasks/pages/list-view/list-view').then((m) => m.ListView),
      },
      {
        path: 'calendar',
        title: 'Calendar View',
        loadComponent: () =>
          import('../tasks/pages/calendar-view/calendar-view').then(
            (m) => m.CalendarView,
          ),
      },
      {
        path: 'hidden',
        title: 'Lano Hidden Tasks',
        loadComponent: () =>
          import('../tasks/pages/hidden-view/hidden-view').then(
            (m) => m.HiddenView,
          ),
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'kanban',
      },
    ],
  },
];

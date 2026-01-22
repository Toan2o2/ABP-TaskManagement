import { Routes } from '@angular/router';
export const tasksRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./task.component').then(m => m.TaskComponent),
  },
];

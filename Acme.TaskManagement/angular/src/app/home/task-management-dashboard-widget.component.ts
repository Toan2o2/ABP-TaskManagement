import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AppTaskService } from '../proxy/app-tasks/app-task.service';
import { PagedResultDto } from '@abp/ng.core';
import { AppTaskDto } from '../proxy/app-tasks/models';
import { LocalizationPipe } from '@abp/ng.core';

@Component({
  selector: 'app-task-management-dashboard-widget',
  standalone: true,
  imports: [CommonModule, RouterModule, LocalizationPipe],
  template: `
    <div class="card h-100">
      <div class="card-header">
        <div class="card-title d-flex align-items-center">
          <i class="fas fa-tasks me-2"></i>
          <span>{{ '::Menu:TaskManagement' | abpLocalization }}</span>
        </div>
      </div>
      <div class="card-body">
        <div class="row g-3 mb-3">
          <div class="col-6">
            <div class="d-flex flex-column">
              <span class="text-muted small">{{ '::TotalTasks' | abpLocalization }}</span>
              <span class="h4 mb-0">{{ totalTasks }}</span>
            </div>
          </div>
          <div class="col-6">
            <div class="d-flex flex-column">
              <span class="text-muted small">{{ '::CompletedTasks' | abpLocalization }}</span>
              <span class="h4 mb-0 text-success">{{ completedTasks }}</span>
            </div>
          </div>
          <div class="col-6">
            <div class="d-flex flex-column">
              <span class="text-muted small">{{ '::InProgressTasks' | abpLocalization }}</span>
              <span class="h4 mb-0 text-warning">{{ inProgressTasks }}</span>
            </div>
          </div>
          <div class="col-6">
            <div class="d-flex flex-column">
              <span class="text-muted small">{{ '::NewTasks' | abpLocalization }}</span>
              <span class="h4 mb-0 text-primary">{{ newTasks }}</span>
            </div>
          </div>
        </div>
        <div class="d-grid">
          <a routerLink="/tasks" class="btn btn-primary">
            <i class="fas fa-arrow-right me-1"></i>
            {{ '::ViewAllTasks' | abpLocalization }}
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .card {
      transition: transform 0.2s;
    }
    .card:hover {
      transform: translateY(-2px);
    }
  `]
})
export class TaskManagementDashboardWidgetComponent implements OnInit {
  private taskService = inject(AppTaskService);
  
  totalTasks = 0;
  completedTasks = 0;
  inProgressTasks = 0;
  newTasks = 0;

  ngOnInit() {
    this.loadTaskStatistics();
  }

  private loadTaskStatistics() {
    this.taskService.getList({
      maxResultCount: 1000,
      skipCount: 0
    }).subscribe({
      next: (response: PagedResultDto<AppTaskDto>) => {
        this.totalTasks = response.totalCount;
        
        // Reset counters
        this.completedTasks = 0;
        this.inProgressTasks = 0;
        this.newTasks = 0;
        
        // Count by status
        if (response.items) {
          response.items.forEach(task => {
            switch (task.taskStatus) {
              case 0: // New
                this.newTasks++;
                break;
              case 1: // In Progress
                this.inProgressTasks++;
                break;
              case 2: // Completed
                this.completedTasks++;
                break;
            }
          });
        }
      },
      error: (error) => {
        console.error('Error loading task statistics:', error);
        // Set default values on error
        this.totalTasks = 0;
        this.completedTasks = 0;
        this.inProgressTasks = 0;
        this.newTasks = 0;
      }
    });
  }
}

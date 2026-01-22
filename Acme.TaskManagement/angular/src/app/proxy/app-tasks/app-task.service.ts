import type { AppTaskDto, CreateTaskDto, GetTaskListDto, UpdateTaskDto, UserLookupDto } from './models';
import { RestService, Rest } from '@abp/ng.core';
import type { PagedResultDto, ListResultDto } from '@abp/ng.core';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AppTaskService {
  apiName = 'Default';
  

  create = (input: CreateTaskDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AppTaskDto>({
      method: 'POST',
      url: '/api/app/app-task',
      body: input,
    },
    { apiName: this.apiName,...config });
  

  delete = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>({
      method: 'DELETE',
      url: `/api/app/app-task/${id}`,
    },
    { apiName: this.apiName,...config });
  

  get = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AppTaskDto>({
      method: 'GET',
      url: `/api/app/app-task/${id}`,
    },
    { apiName: this.apiName,...config });
  

  getList = (input: GetTaskListDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PagedResultDto<AppTaskDto>>({
      method: 'GET',
      url: '/api/app/app-task',
      params: { taskStatus: input.taskStatus, assignedUserId: input.assignedUserId, filter: input.filter, sorting: input.sorting, skipCount: input.skipCount, maxResultCount: input.maxResultCount },
    },
    { apiName: this.apiName,...config });
  

  update = (id: string, input: UpdateTaskDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AppTaskDto>({
      method: 'PUT',
      url: `/api/app/app-task/${id}`,
      body: input,
    },
    { apiName: this.apiName,...config });

  getUserLookup = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, ListResultDto<UserLookupDto>>({
      method: 'GET',
      url: '/api/app/app-task/user-lookup',
    },
    { apiName: this.apiName,...config });

  constructor(private restService: RestService) {}
}

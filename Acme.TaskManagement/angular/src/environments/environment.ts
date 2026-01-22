import { Environment } from '@abp/ng.core';

const baseUrl = 'http://localhost:4200';

export const environment = {
  production: false,
  application: {
    baseUrl,
    name: 'TaskManagement',
    logoUrl: '',
  },
  oAuthConfig: {
    issuer: 'https://localhost:44315/',
    redirectUri: baseUrl,
    clientId: 'TaskManagement_App',
    responseType: 'code',
    scope: 'offline_access TaskManagement',
    requireHttps: true,
  },
  apis: {
    default: {
      url: 'https://localhost:44315',
      rootNamespace: 'Acme.TaskManagement',
    },
  },
} as Environment;

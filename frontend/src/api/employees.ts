import type { Employee, EmployeeInput } from '../types/models';
import { createResourceApi } from './resource';

export const employeesApi = createResourceApi<Employee, EmployeeInput>('/api/employees');

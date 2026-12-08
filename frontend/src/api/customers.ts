import type { Customer, CustomerInput } from '../types/models';
import { createResourceApi } from './resource';

export const customersApi = createResourceApi<Customer, CustomerInput>('/api/customers');

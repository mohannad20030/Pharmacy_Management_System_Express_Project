import type { Supplier, SupplierInput } from '../types/models';
import { createResourceApi } from './resource';

export const suppliersApi = createResourceApi<Supplier, SupplierInput>('/api/suppliers');

import type { Medicine, MedicineInput } from '../types/models';
import { createResourceApi } from './resource';

export const medicinesApi = createResourceApi<Medicine, MedicineInput>('/api/medicines');

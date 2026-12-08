import type { Category, CategoryInput } from '../types/models';
import { createResourceApi } from './resource';

export const categoriesApi = createResourceApi<Category, CategoryInput>('/api/categories');

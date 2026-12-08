import type { Order, OrderInput } from '../types/models';
import { createResourceApi } from './resource';

export const ordersApi = createResourceApi<Order, OrderInput>('/api/orders');

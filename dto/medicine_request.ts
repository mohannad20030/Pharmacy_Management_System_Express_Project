import { z } from 'zod';

export const medicineSchema = z.object({
    medicine_name: z.string({ error: 'medicine_name is required' })
        .trim()
        .min(2, 'medicine_name must be at least 2 characters')
        .max(100, 'medicine_name cannot be longer than 100 characters'),
    price: z.number({ error: 'price must be a number' })
        .positive('price must be greater than 0'),
    stock: z.number({ error: 'stock is required' })
        .int('stock must be a whole number')
        .min(0, 'stock cannot be negative'),
    expiry_date: z.iso.date('expiry_date must be a date like 2027-06-30'),
    category_id: z.number({ error: 'category_id must be a number' })
        .int('category_id must be a whole number')
        .positive('category_id must be greater than 0')
        .nullable()
        .optional()
});

import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';
import { houses } from '@/lib/schema';

export const createHouseSchema = createInsertSchema(houses, {
  address: (s) => s.trim().min(1).max(300),
  contactDetails: (s) => s.trim().min(1).max(300),
  findersComment: (s) => s.trim().max(2000),
}).pick({ address: true, contactDetails: true, findersComment: true });

export type CreateHouseInput = z.infer<typeof createHouseSchema>;
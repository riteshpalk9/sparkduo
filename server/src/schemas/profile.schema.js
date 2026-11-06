import { z } from 'zod';

export const updateProfileSchema = {
  body: z.object({
    name: z.string().trim().min(1).optional(),
    age: z.union([z.number().int().min(18), z.string()]).optional(),
    profession: z.string().trim().optional(),
    location: z.string().trim().optional(),
    bio: z.string().max(1000).optional(),
    mode: z.enum(['spark', 'duo', 'hybrid']).optional(),
    preferences: z.record(z.string(), z.any()).optional(),
    showLastActive: z.boolean().optional()
  }).passthrough()
};

export const toggleLastActiveSchema = {
  body: z.object({
    showLastActive: z.boolean({
      message: 'showLastActive must be a boolean'
    })
  })
};

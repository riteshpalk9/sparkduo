import { z } from 'zod';

export const swipeSchema = {
  body: z.object({
    candidateId: z.string({ message: 'candidateId and action are required' })
      .min(1, 'candidateId and action are required'),
    action: z.enum(['like', 'pass', 'super_spark'], {
      message: 'action must be like, pass, or super_spark'
    })
  })
};

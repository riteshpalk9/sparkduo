import { z } from 'zod';

export const selectDuoSchema = {
  body: z.object({
    candidateId: z.string({ message: 'candidateId is required' })
      .min(1, 'candidateId is required')
  })
};

export const duoMathSchema = {
  params: z.object({
    candidateId: z.string({ message: 'candidateId is required' })
      .min(1, 'candidateId is required')
  })
};

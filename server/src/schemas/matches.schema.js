import { z } from 'zod';

export const postMessageSchema = {
  params: z.object({
    matchId: z.string({ required_error: 'Match ID is required' }).min(1, 'Match ID is required')
  }),
  body: z.object({
    text: z.string({ required_error: 'Message text cannot be empty' })
      .trim()
      .min(1, 'Message text cannot be empty')
      .max(2000, 'Message cannot exceed 2000 characters'),
    senderId: z.string().optional()
  })
};

export const matchIdParamSchema = {
  params: z.object({
    matchId: z.string({ required_error: 'Match ID is required' }).min(1, 'Match ID is required')
  })
};

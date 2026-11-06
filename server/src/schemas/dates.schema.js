import { z } from 'zod';

export const rankDatesSchema = {
  params: z.object({
    matchId: z.string({ message: 'Match ID is required' }).min(1, 'Match ID is required')
  }),
  body: z.object({
    rankedActivityIds: z.array(z.string(), {
      message: 'rankedActivityIds must be a non-empty array of activity IDs'
    }).nonempty({
      message: 'rankedActivityIds must be a non-empty array of activity IDs'
    })
  })
};

export const scheduleDateSchema = {
  params: z.object({
    matchId: z.string({ message: 'Match ID is required' }).min(1, 'Match ID is required')
  }),
  body: z.object({
    activityTitle: z.string({ message: 'activityTitle, dateTime, and venueName are required' })
      .min(1, 'activityTitle, dateTime, and venueName are required'),
    dateTime: z.string({ message: 'activityTitle, dateTime, and venueName are required' })
      .min(1, 'activityTitle, dateTime, and venueName are required'),
    venueName: z.string({ message: 'activityTitle, dateTime, and venueName are required' })
      .min(1, 'activityTitle, dateTime, and venueName are required'),
    venueAddress: z.string().optional(),
    note: z.string().optional()
  })
};

export const respondInviteSchema = {
  params: z.object({
    matchId: z.string({ message: 'Match ID is required' }).min(1, 'Match ID is required')
  }),
  body: z.object({
    action: z.enum(['accept', 'reschedule'], {
      message: 'action must be either accept or reschedule'
    }),
    newTime: z.string().optional()
  })
};

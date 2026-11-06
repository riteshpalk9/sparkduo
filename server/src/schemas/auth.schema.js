import { z } from 'zod';

const passwordComplexityRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
const passwordErrorMessage = 'Password must be at least 8 characters long and include an uppercase letter, a lowercase letter, and a number.';

export const passwordSchema = z.string({ message: 'Password is required' })
  .min(8, passwordErrorMessage)
  .regex(passwordComplexityRegex, passwordErrorMessage);

export const registerSchema = {
  body: z.object({
    email: z.string({ message: 'Email and password are required' })
      .trim()
      .min(1, 'Email and password are required')
      .email('Please provide a valid email address'),
    password: z.string({ message: 'Email and password are required' })
      .min(1, 'Email and password are required')
      .pipe(passwordSchema),
    name: z.string().trim().min(1).optional(),
    age: z.union([z.number().int().min(18), z.string().regex(/^\d+$/)]).optional(),
    profession: z.string().trim().optional(),
    location: z.string().trim().optional()
  })
};

export const loginSchema = {
  body: z.object({
    email: z.string({ message: 'Email and password are required' })
      .trim()
      .min(1, 'Email and password are required')
      .email('Please provide a valid email address'),
    password: z.string({ message: 'Email and password are required' })
      .min(1, 'Email and password are required')
  })
};

export const verifyOtpSchema = {
  body: z.object({
    email: z.string({ message: 'Email and 6-digit verification code are required' })
      .trim()
      .min(1, 'Email and 6-digit verification code are required'),
    otp: z.union([z.string(), z.number()], {
      message: 'Email and 6-digit verification code are required'
    })
      .transform(val => String(val).trim())
      .pipe(z.string().min(1, 'Email and 6-digit verification code are required'))
  })
};

export const resendOtpSchema = {
  body: z.object({
    email: z.string({ message: 'Email is required' })
      .trim()
      .min(1, 'Email is required'),
    type: z.enum(['verification', 'password_reset']).optional()
  })
};

export const forgotPasswordSchema = {
  body: z.object({
    email: z.string({ message: 'Email is required' })
      .trim()
      .min(1, 'Email is required')
      .email('Please provide a valid email address')
  })
};

export const resetPasswordSchema = {
  body: z.object({
    email: z.string({ message: 'Email, verification code, and new password are required' })
      .trim()
      .min(1, 'Email, verification code, and new password are required'),
    otp: z.union([z.string(), z.number()], {
      message: 'Email, verification code, and new password are required'
    })
      .transform(val => String(val).trim())
      .pipe(z.string().min(1, 'Email, verification code, and new password are required')),
    newPassword: z.string({ message: 'Email, verification code, and new password are required' })
      .min(1, 'Email, verification code, and new password are required')
      .pipe(passwordSchema)
  })
};

export const demoLoginSchema = {
  body: z.object({
    mode: z.enum(['dater', 'maya', 'julian']).optional()
  }).optional()
};

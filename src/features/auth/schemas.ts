import { z } from 'zod'

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const MAX_TEXT = 150
const MAX_PASSWORD_BYTES = 72

export const authSearchSchema = z.object({
  volta: z.string().optional().catch(undefined),
  motivo: z.enum(['sessao', 'carrinho', 'admin']).optional().catch(undefined),
})

export type AuthSearch = z.infer<typeof authSearchSchema>

export const nameSchema = z
  .string()
  .refine((value) => value.trim().length > 0, 'Informe seu nome.')
  .refine((value) => value.length <= MAX_TEXT, 'Use até 150 caracteres.')

export const emailSchema = z
  .string()
  .refine((value) => value.trim().length > 0, 'Informe seu e-mail.')
  .refine((value) => value.length <= MAX_TEXT, 'Use até 150 caracteres.')
  .refine(
    (value) => value.trim().length === 0 || EMAIL_PATTERN.test(value),
    'Escreva o e-mail completo, como nome@exemplo.com.',
  )

export const passwordSchema = z
  .string()
  .refine((value) => value.trim().length > 0, 'Informe uma senha.')
  .refine(
    (value) => value.trim().length === 0 || value.length >= 8,
    'A senha precisa de pelo menos 8 caracteres.',
  )
  .refine(
    (value) => new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES,
    'A senha passou do tamanho aceito.',
  )

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
})

export type RegisterValues = z.infer<typeof registerSchema>

export const loginSchema = z.object({
  email: z.string().min(1, 'Informe seu e-mail.'),
  password: z.string().min(1, 'Informe sua senha.'),
})

export type LoginValues = z.infer<typeof loginSchema>

const SERVER_FIELD_TEXTS: Record<string, string> = {
  'User name cannot be empty': 'Informe seu nome.',
  'User name cannot exceed 150 characters': 'Use até 150 caracteres.',
  'User email cannot be empty': 'Informe seu e-mail.',
  'User email cannot exceed 150 characters': 'Use até 150 caracteres.',
  'User email is not a valid address': 'Escreva o e-mail completo, como nome@exemplo.com.',
  'User password cannot be empty': 'Informe uma senha.',
  'User password must have at least 8 characters': 'A senha precisa de pelo menos 8 caracteres.',
}

export function translateFieldError(message: string): string | undefined {
  return SERVER_FIELD_TEXTS[message]
}

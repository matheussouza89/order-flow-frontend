import { z } from 'zod'
import type { ProductRequest } from '@/shared/api/types'
import { pageParam } from '@/shared/lib/pageSearch'

export const NAME_MAX = 150
export const DESCRIPTION_MAX = 1000
const PRICE_CEILING = 10_000_000_000

const WITH_COMMA = /^(\d{1,3}(\.\d{3})+|\d+),\d+$/
const WITHOUT_COMMA = /^\d+(\.\d+)?$/

function canonicalPrice(text: string): string | null {
  const compact = text.replace(/R\$/gi, '').replace(/\s/g, '')
  if (WITH_COMMA.test(compact)) return compact.replace(/\./g, '').replace(',', '.')
  if (WITHOUT_COMMA.test(compact)) return compact
  return null
}

export function parsePrice(text: string): number | null {
  const canonical = canonicalPrice(text)
  return canonical === null ? null : Number(canonical)
}

function priceError(text: string): string | null {
  if (text.trim() === '') return 'Informe o preço.'
  const canonical = canonicalPrice(text)
  if (canonical === null) return 'Escreva o preço como 1.599,90.'
  if ((canonical.split('.')[1] ?? '').length > 2) return 'Use no máximo duas casas decimais.'
  const value = Number(canonical)
  if (value <= 0) return 'O preço precisa ser maior que zero.'
  if (value >= PRICE_CEILING) return 'O preço passou do limite aceito.'
  return null
}

export const productFormSchema = z.object({
  name: z
    .string()
    .refine((value) => value.trim() !== '', 'Informe o nome do produto.')
    .refine((value) => value.trim().length <= NAME_MAX, `Use até ${NAME_MAX} caracteres.`),
  description: z
    .string()
    .refine(
      (value) => value.trim().length <= DESCRIPTION_MAX,
      `Use até ${DESCRIPTION_MAX} caracteres.`,
    ),
  price: z.string().superRefine((value, context) => {
    const message = priceError(value)
    if (message) context.addIssue({ code: 'custom', message })
  }),
})

export type ProductFormValues = z.infer<typeof productFormSchema>

export function toProductRequest(values: ProductFormValues): ProductRequest {
  const description = values.description.trim()
  return {
    name: values.name.trim(),
    description: description === '' ? null : description,
    price: parsePrice(values.price) ?? 0,
  }
}

const priceInput = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatPriceInput(price: number): string {
  return priceInput.format(price)
}

const SERVER_TEXTS: Record<string, string> = {
  'Product name cannot be empty': 'Informe o nome do produto.',
  'Product name cannot exceed 150 characters': `Use até ${NAME_MAX} caracteres.`,
  'Product description cannot exceed 1000 characters': `Use até ${DESCRIPTION_MAX} caracteres.`,
  'Product price cannot be negative': 'O preço precisa ser maior que zero.',
}

export function translateProductError(message: string): string | undefined {
  return SERVER_TEXTS[message]
}

export const adminProductsSearchSchema = z.object({ page: pageParam })

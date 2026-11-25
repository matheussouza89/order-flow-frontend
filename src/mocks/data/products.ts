import type { ProductResponse } from '@/shared/api/types'

const CATALOG: [string, string | null, number][] = [
  ['Mouse sem fio', 'Sensor de 26.000 DPI, 63 g e bateria para 90 horas de uso contínuo.', 279.9],
  ['Teclado mecânico TKL', 'Switches lineares, sem teclado numérico, cabo destacável.', 489.9],
  ['Monitor 27" 165 Hz', 'Painel IPS de 27 polegadas, 2560 × 1440.', 1599],
  ['Headset USB', null, 349.9],
  ['Mousepad estendido', 'Base de borracha e costura nas bordas, 90 × 40 cm.', 89.9],
  ['Webcam Full HD', 'Foco automático e microfone duplo.', 299.9],
  ['Microfone condensador', null, 459.9],
  ['Hub USB-C 7 em 1', 'HDMI 4K, leitor de cartão e carga de 100 W.', 239.9],
  ['Suporte de monitor', 'Braço articulado para telas de até 32 polegadas.', 389.9],
  ['Cadeira ergonômica', 'Apoio lombar ajustável e braços 4D.', 1899],
]

function productAt(index: number): ProductResponse {
  const [name, description, price] = CATALOG[index % CATALOG.length] ?? ['Produto', null, 10]
  const round = Math.floor(index / CATALOG.length)
  const createdAt = new Date(Date.UTC(2026, 10, 18, 12, 0, 0) - index * 3_600_000).toISOString()
  return {
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    name: round === 0 ? name : `${name} ${round + 1}`,
    description,
    price: price + round * 10,
    createdAt,
    updatedAt: createdAt,
  }
}

export const products: ProductResponse[] = Array.from({ length: 30 }, (_, index) =>
  productAt(index),
)

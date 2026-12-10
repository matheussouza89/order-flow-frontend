export type Uuid = string
export type IsoInstant = string
export type Money = number

export type ErrorResponse = { status: number; message: string; errors: Record<string, string> }

export type PageResponse<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type Role = 'USER' | 'ADMIN'

export type JwtPayload = { iss: string; sub: Uuid; roles: Role[]; iat: number; exp: number }

export type TokenResponse = {
  token: string
  type: 'Bearer'
  expiresIn: number
  refreshToken: string
}

export type UserResponse = {
  id: Uuid
  name: string
  email: string
  createdAt: IsoInstant
  updatedAt: IsoInstant
}

export type RegisterRequest = { name: string; email: string; password: string }
export type LoginRequest = { email: string; password: string }

export type ProductResponse = {
  id: Uuid
  name: string
  description: string | null
  price: Money
  createdAt: IsoInstant
  updatedAt: IsoInstant
}

export type CartItemResponse = {
  productId: Uuid
  productName: string
  quantity: number
  price: Money
  totalPrice: Money
}

export type CartResponse = { id: string; items: CartItemResponse[]; total: Money }

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'

export type OrderItemResponse = {
  id: Uuid
  productId: Uuid
  productName: string
  unitPrice: Money
  quantity: number
  subtotal: Money
}

export type OrderResponse = {
  id: Uuid
  status: OrderStatus
  total: Money
  items: OrderItemResponse[]
  createdAt: IsoInstant
  updatedAt: IsoInstant
}

export type IsoDate = string

export type ProductRequest = { name: string; description: string | null; price: number }

export type DailySalesResponse = { date: IsoDate; total: Money }

export type TopProductResponse = { productId: Uuid; productName: string; quantity: number }

export type RebuildResponse = { rebuilt: number }

export type NotificationState = 'PENDING' | 'SENT' | 'NO_RECIPIENT' | 'FAILED' | 'SUPERSEDED'

export type NotificationResponse = {
  id: Uuid
  orderId: Uuid
  orderStatus: Exclude<OrderStatus, 'PENDING'>
  state: NotificationState
  attempts: number
  lastError: string | null
  updatedAt: IsoInstant
}

export type ImportResponse = { imported: number }

export type PaymentStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'FAILED'

export type PaymentResponse = {
  id: Uuid
  orderId: Uuid
  amount: Money
  status: PaymentStatus
  gatewayReference: string | null
  reason: string | null
  createdAt: IsoInstant
  updatedAt: IsoInstant
}

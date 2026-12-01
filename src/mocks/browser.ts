import { setupWorker } from 'msw/browser'
import { seedDemo } from './demo'
import { handlers } from './handlers'

seedDemo()

export const worker = setupWorker(...handlers)

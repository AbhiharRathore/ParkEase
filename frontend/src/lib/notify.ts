import { toast } from 'sonner'

export const notify = (text: string, error = false) =>
  error ? toast.error(text) : toast.success(text)

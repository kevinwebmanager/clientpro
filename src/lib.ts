import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const configured = Boolean(
  url && key && !url.includes('YOUR_PROJECT') && !key.includes('YOUR_')
)

export const supabase = configured
  ? createClient(url!, key!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null

export type Currency = 'FCFA' | 'EUR' | 'USD'
export type Language = 'fr' | 'en' | 'es'

export const money = (amount: number, currency: Currency = 'FCFA') => {
  const locale = currency === 'FCFA' ? 'fr-FR' : currency === 'EUR' ? 'fr-FR' : 'en-US'

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency === 'FCFA' ? 'XOF' : currency,
    maximumFractionDigits: currency === 'FCFA' ? 0 : 2
  }).format(amount)
}

export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : 'Une erreur est survenue.'

import { redirect } from 'next/navigation'
import { createClient } from '@/backend/supabase/server'
import { AuthCard } from '@/frontend/components/auth-card'

interface LoginPageProps {
  searchParams: Promise<{ error?: string; error_description?: string; next?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    redirect('/dashboard')
  }

  const params = await searchParams

  return (
    <AuthCard
      error={params.error}
      errorDescription={params.error_description}
      nextPath={params.next}
    />
  )
}

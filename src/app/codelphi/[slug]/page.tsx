import { notFound } from 'next/navigation'
import { CodelphiArticleView } from '@/components/views/codelphi-article-view'
import {
  getCodelphiArticleBySlug,
  getCodelphiNeighbours,
} from '@/lib/services/codelphi'
import { getAuthenticatedProfile } from '@/lib/services/users'

interface CodelphiArticlePageProps {
  params: Promise<{ slug: string }>
}

export default async function CodelphiArticlePage({ params }: CodelphiArticlePageProps) {
  const { slug } = await params
  const auth = await getAuthenticatedProfile()
  const role = auth?.profile?.role ?? null
  const isStaff = role === 'member' || role === 'lead'

  const article = await getCodelphiArticleBySlug(slug, isStaff)

  if (!article) {
    notFound()
  }

  const neighbours =
    article.status === 'published'
      ? await getCodelphiNeighbours(article.issueNumber)
      : { previous: null, next: null }

  return <CodelphiArticleView role={role} article={article} neighbours={neighbours} />
}

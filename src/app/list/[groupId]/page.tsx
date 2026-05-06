import Link from 'next/link'
import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getGroup } from '@/lib/actions/groups'
import { getItems } from '@/lib/actions/items'
import Header from '@/components/layout/Header'
import ItemList from '@/components/features/ItemList'
import AddItemForm from '@/components/features/AddItemForm'
import CopyButton from '@/components/features/CopyButton'
import { Badge } from '@/components/ui/badge'

export default async function ListPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [group, items] = await Promise.all([
    getGroup(groupId),
    getItems(groupId),
  ])

  if (!group) notFound()

  // 예산 계산
  const uncheckedCount = items.filter((i) => !i.is_checked).length
  const checkedCount = items.filter((i) => i.is_checked).length
  const totalPrice = items
    .filter((i) => !i.is_checked && i.price)
    .reduce((sum, i) => sum + (i.price ?? 0) * i.quantity, 0)

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} />
      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-8">
        {/* 상단: 브레드크럼 + 그룹명 */}
        <div className="mb-6">
          <Link href="/groups" className="text-sm text-muted-foreground hover:text-foreground">
            ← 내 그룹
          </Link>
          <h1 className="text-2xl font-semibold mt-1">{group.name}</h1>
        </div>

        {/* 통계 바 */}
        <div className="flex items-center gap-4 mb-6 flex-wrap">
          <span className="text-sm text-muted-foreground">
            미구매 <strong className="text-foreground">{uncheckedCount}개</strong>
          </span>
          <span className="text-sm text-muted-foreground">
            구매완료 <strong className="text-foreground">{checkedCount}개</strong>
          </span>
          {totalPrice > 0 && (
            <span className="text-sm text-muted-foreground">
              예상 금액 <strong className="text-foreground">{totalPrice.toLocaleString('ko-KR')}원</strong>
            </span>
          )}
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs text-muted-foreground">초대 코드</span>
            <Badge variant="outline" className="font-mono">{group.invite_code}</Badge>
            <CopyButton code={group.invite_code} />
          </div>
        </div>

        {/* 아이템 추가 폼 */}
        <div className="mb-6">
          <AddItemForm groupId={groupId} />
        </div>

        {/* 아이템 목록 */}
        <ItemList items={items} />
      </main>
    </div>
  )
}

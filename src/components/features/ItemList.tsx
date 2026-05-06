'use client'

import { useTransition } from 'react'
import { toggleCheck, toggleFavorite, toggleUrgent, deleteItem } from '@/lib/actions/items'
import { Badge } from '@/components/ui/badge'
import type { Item } from '@/types'

function formatPrice(price: number | null, quantity: number) {
  if (!price) return null
  const total = price * quantity
  return total.toLocaleString('ko-KR') + '원'
}

function emailShort(email: string | null) {
  if (!email) return '알 수 없음'
  return email.split('@')[0]
}

function ItemRow({ item }: { item: Item }) {
  const [isPending, startTransition] = useTransition()

  function handle(action: () => Promise<unknown>) {
    startTransition(async () => { await action() })
  }

  const priceDisplay = formatPrice(item.price, item.quantity)

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-opacity ${
        isPending ? 'opacity-50' : ''
      } ${item.is_checked ? 'bg-muted/40' : 'bg-background'}`}
    >
      {/* 체크 버튼 */}
      <button
        onClick={() => handle(() => toggleCheck(item.id, item.group_id, item.is_checked))}
        className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
          item.is_checked
            ? 'bg-primary border-primary text-primary-foreground'
            : 'border-muted-foreground hover:border-primary'
        }`}
        title={item.is_checked ? '구매 취소' : '구매 완료'}
      >
        {item.is_checked && (
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      {/* 긴급 배지 */}
      {item.is_urgent && !item.is_checked && (
        <Badge variant="destructive" className="text-xs px-1.5 py-0 flex-shrink-0">긴급</Badge>
      )}

      {/* 이름 + 수량 */}
      <span className={`flex-1 font-medium ${item.is_checked ? 'line-through text-muted-foreground' : ''}`}>
        {item.name}
        {item.quantity > 1 && (
          <span className="text-muted-foreground font-normal"> × {item.quantity}</span>
        )}
      </span>

      {/* 가격 */}
      {priceDisplay && (
        <span className="text-sm text-muted-foreground w-24 text-right flex-shrink-0">
          {priceDisplay}
        </span>
      )}

      {/* 추가자 / 구매자 */}
      <span className="text-xs text-muted-foreground w-28 text-right flex-shrink-0">
        {item.is_checked && item.checked_by_email
          ? `${emailShort(item.checked_by_email)} 구매`
          : item.added_by_email
          ? `${emailShort(item.added_by_email)} 추가`
          : ''}
      </span>

      {/* 즐겨찾기 */}
      <button
        onClick={() => handle(() => toggleFavorite(item.id, item.group_id, item.is_favorite))}
        className={`text-lg transition-colors flex-shrink-0 ${
          item.is_favorite ? 'text-yellow-400' : 'text-muted-foreground hover:text-yellow-400'
        }`}
        title={item.is_favorite ? '즐겨찾기 해제' : '즐겨찾기'}
      >
        ★
      </button>

      {/* 긴급 토글 */}
      {!item.is_checked && (
        <button
          onClick={() => handle(() => toggleUrgent(item.id, item.group_id, item.is_urgent))}
          className={`text-xs px-2 py-0.5 rounded border transition-colors flex-shrink-0 ${
            item.is_urgent
              ? 'bg-red-100 text-red-600 border-red-200 hover:bg-red-200'
              : 'text-muted-foreground border-muted hover:border-red-300 hover:text-red-400'
          }`}
          title={item.is_urgent ? '긴급 해제' : '긴급 설정'}
        >
          !
        </button>
      )}

      {/* 삭제 */}
      <button
        onClick={() => handle(() => deleteItem(item.id, item.group_id))}
        className="text-muted-foreground hover:text-destructive transition-colors flex-shrink-0 text-sm"
        title="삭제"
      >
        ✕
      </button>
    </div>
  )
}

export default function ItemList({ items }: { items: Item[] }) {
  const urgentItems = items.filter((i) => i.is_urgent && !i.is_checked)
  const regularItems = items.filter((i) => !i.is_urgent && !i.is_checked)
  const checkedItems = items.filter((i) => i.is_checked)

  if (items.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-muted-foreground border rounded-lg border-dashed">
        <p className="text-sm">아직 아이템이 없습니다. 위에서 추가해보세요!</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {urgentItems.length > 0 && (
        <section>
          <h3 className="text-sm font-medium text-red-600 mb-2">긴급 아이템</h3>
          <div className="space-y-2">
            {urgentItems.map((item) => <ItemRow key={item.id} item={item} />)}
          </div>
        </section>
      )}

      {regularItems.length > 0 && (
        <section>
          <h3 className="text-sm font-medium text-muted-foreground mb-2">장봐야 할 것들</h3>
          <div className="space-y-2">
            {regularItems.map((item) => <ItemRow key={item.id} item={item} />)}
          </div>
        </section>
      )}

      {checkedItems.length > 0 && (
        <section>
          <h3 className="text-sm font-medium text-muted-foreground mb-2">구매 완료</h3>
          <div className="space-y-2">
            {checkedItems.map((item) => <ItemRow key={item.id} item={item} />)}
          </div>
        </section>
      )}
    </div>
  )
}

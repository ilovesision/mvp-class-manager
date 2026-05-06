'use client'

import { useRef, useState, useTransition } from 'react'
import { addItem } from '@/lib/actions/items'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function AddItemForm({ groupId }: { groupId: string }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [isPending, startTransition] = useTransition()
  const [isUrgent, setIsUrgent] = useState(false)
  const [error, setError] = useState('')

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const formData = new FormData(e.currentTarget)
    formData.set('is_urgent', String(isUrgent))

    startTransition(async () => {
      const result = await addItem(groupId, formData)
      if (result?.error) {
        setError(result.error)
      } else {
        formRef.current?.reset()
        setIsUrgent(false)
      }
    })
  }

  return (
    <div className="border rounded-lg p-4 bg-muted/30">
      <h2 className="text-sm font-medium mb-3">아이템 추가</h2>
      <form ref={formRef} onSubmit={handleSubmit}>
        <div className="flex gap-2 items-end">
          <div className="flex-1 space-y-1">
            <Label htmlFor="item-name" className="text-xs">이름 *</Label>
            <Input id="item-name" name="name" placeholder="예: 우유, 계란" required />
          </div>
          <div className="w-20 space-y-1">
            <Label htmlFor="item-qty" className="text-xs">수량</Label>
            <Input id="item-qty" name="quantity" type="number" min={1} defaultValue={1} />
          </div>
          <div className="w-28 space-y-1">
            <Label htmlFor="item-price" className="text-xs">가격(원)</Label>
            <Input id="item-price" name="price" type="number" min={0} placeholder="0" />
          </div>
          <div className="flex items-center gap-1.5 pb-0.5">
            <button
              type="button"
              onClick={() => setIsUrgent((v) => !v)}
              className={`px-3 py-2 rounded-md text-sm border transition-colors ${
                isUrgent
                  ? 'bg-red-500 text-white border-red-500'
                  : 'border-input bg-background text-muted-foreground hover:bg-muted'
              }`}
            >
              긴급
            </button>
          </div>
          <Button type="submit" disabled={isPending} className="pb-0.5">
            {isPending ? '추가 중...' : '추가'}
          </Button>
        </div>
        {error && <p className="text-sm text-destructive mt-2">{error}</p>}
      </form>
    </div>
  )
}

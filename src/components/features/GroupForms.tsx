'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createGroup, joinGroup } from '@/lib/actions/groups'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function CreateGroupForm() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await createGroup(formData)
      if ('error' in result) {
        setError(result.error as string)
      } else {
        router.push(`/list/${result.groupId}`)
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">새 그룹 만들기</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="new-group-name">그룹 이름</Label>
            <Input
              id="new-group-name"
              name="name"
              placeholder="예: 우리집 장보기, 룸메이트"
              required
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? '생성 중...' : '그룹 만들기'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export function JoinGroupForm() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await joinGroup(formData)
      if ('error' in result) {
        setError(result.error as string)
      } else {
        router.push(`/list/${result.groupId}`)
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">초대 코드로 참여</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="invite-code">초대 코드</Label>
            <Input
              id="invite-code"
              name="invite_code"
              placeholder="6자리 코드 입력"
              maxLength={6}
              className="uppercase"
              required
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" variant="outline" className="w-full" disabled={isPending}>
            {isPending ? '참여 중...' : '그룹 참여'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

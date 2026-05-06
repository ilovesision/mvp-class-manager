import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getMyGroups } from '@/lib/actions/groups'
import Header from '@/components/layout/Header'
import { CreateGroupForm, JoinGroupForm } from '@/components/features/GroupForms'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default async function GroupsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const groups = await getMyGroups()

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} />
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-8">
        <h1 className="text-2xl font-semibold mb-8">내 장보기 그룹</h1>
        <div className="grid grid-cols-3 gap-8">
          {/* 그룹 목록 */}
          <div className="col-span-2">
            {groups.length === 0 ? (
              <div className="flex items-center justify-center h-64 text-muted-foreground border rounded-lg border-dashed">
                <div className="text-center">
                  <p className="mb-1">아직 속한 그룹이 없습니다.</p>
                  <p className="text-sm">새 그룹을 만들거나 초대 코드로 참여해보세요.</p>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {groups.map((group) => (
                  <Link key={group.id} href={`/list/${group.id}`}>
                    <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                      <CardHeader>
                        <CardTitle className="text-base">{group.name}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">초대 코드</span>
                          <Badge variant="outline" className="font-mono text-xs">
                            {group.invite_code}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* 사이드: 그룹 생성 / 참여 */}
          <div className="space-y-4">
            <CreateGroupForm />
            <JoinGroupForm />
          </div>
        </div>
      </main>
    </div>
  )
}

'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Group } from '@/types'

function generateInviteCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

export async function getMyGroups(): Promise<Group[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: memberships } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', user.id)

  if (!memberships?.length) return []

  const groupIds = memberships.map((m) => m.group_id)

  const { data: groups } = await supabase
    .from('groups')
    .select('*')
    .in('id', groupIds)
    .order('created_at', { ascending: false })

  return groups ?? []
}

export async function createGroup(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const name = (formData.get('name') as string)?.trim()
  if (!name) return { error: '그룹 이름을 입력해주세요.' }

  const invite_code = generateInviteCode()

  const { data: group, error } = await supabase
    .from('groups')
    .insert({ name, invite_code, owner_id: user.id })
    .select()
    .single()

  if (error) return { error: error.message }

  await supabase.from('group_members').insert({ group_id: group.id, user_id: user.id })

  revalidatePath('/groups')
  return { success: true as const, groupId: group.id }
}

export async function joinGroup(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const invite_code = (formData.get('invite_code') as string)?.trim().toUpperCase()
  if (!invite_code) return { error: '초대 코드를 입력해주세요.' }

  const { data: group, error: groupError } = await supabase
    .from('groups')
    .select('id')
    .eq('invite_code', invite_code)
    .single()

  if (groupError || !group) return { error: '유효하지 않은 초대 코드입니다.' }

  const { error } = await supabase
    .from('group_members')
    .insert({ group_id: group.id, user_id: user.id })

  if (error) {
    if (error.code === '23505') return { error: '이미 참여 중인 그룹입니다.' }
    return { error: error.message }
  }

  revalidatePath('/groups')
  return { success: true as const, groupId: group.id }
}

export async function getGroup(groupId: string): Promise<Group | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: member } = await supabase
    .from('group_members')
    .select('id')
    .eq('group_id', groupId)
    .eq('user_id', user.id)
    .single()

  if (!member) return null

  const { data: group } = await supabase
    .from('groups')
    .select('*')
    .eq('id', groupId)
    .single()

  return group ?? null
}

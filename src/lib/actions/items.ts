'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Item } from '@/types'

export async function getItems(groupId: string): Promise<Item[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from('items')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: true })

  return data ?? []
}

export async function addItem(groupId: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const name = (formData.get('name') as string)?.trim()
  if (!name) return { error: '아이템 이름을 입력해주세요.' }

  const quantity = parseInt(formData.get('quantity') as string) || 1
  const priceRaw = formData.get('price') as string
  const price = priceRaw ? parseInt(priceRaw) : null
  const is_urgent = formData.get('is_urgent') === 'true'

  const { error } = await supabase.from('items').insert({
    group_id: groupId,
    name,
    quantity,
    price,
    is_urgent,
    added_by: user.id,
    added_by_email: user.email,
  })

  if (error) return { error: error.message }

  revalidatePath(`/list/${groupId}`)
  return { success: true as const }
}

export async function toggleCheck(itemId: string, groupId: string, currentChecked: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: '로그인이 필요합니다.' }

  const { error } = await supabase.from('items').update({
    is_checked: !currentChecked,
    checked_by: !currentChecked ? user.id : null,
    checked_by_email: !currentChecked ? user.email : null,
    checked_at: !currentChecked ? new Date().toISOString() : null,
  }).eq('id', itemId)

  if (error) return { error: error.message }

  revalidatePath(`/list/${groupId}`)
  return { success: true as const }
}

export async function toggleFavorite(itemId: string, groupId: string, currentFavorite: boolean) {
  const supabase = await createClient()

  const { error } = await supabase.from('items').update({
    is_favorite: !currentFavorite,
  }).eq('id', itemId)

  if (error) return { error: error.message }

  revalidatePath(`/list/${groupId}`)
  return { success: true as const }
}

export async function toggleUrgent(itemId: string, groupId: string, currentUrgent: boolean) {
  const supabase = await createClient()

  const { error } = await supabase.from('items').update({
    is_urgent: !currentUrgent,
  }).eq('id', itemId)

  if (error) return { error: error.message }

  revalidatePath(`/list/${groupId}`)
  return { success: true as const }
}

export async function deleteItem(itemId: string, groupId: string) {
  const supabase = await createClient()

  const { error } = await supabase.from('items').delete().eq('id', itemId)
  if (error) return { error: error.message }

  revalidatePath(`/list/${groupId}`)
  return { success: true as const }
}

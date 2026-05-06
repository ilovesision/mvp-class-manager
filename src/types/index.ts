export type Group = {
  id: string
  name: string
  invite_code: string
  owner_id: string
  created_at: string
}

export type GroupMember = {
  id: string
  group_id: string
  user_id: string
  joined_at: string
}

export type Item = {
  id: string
  group_id: string
  name: string
  quantity: number
  price: number | null
  is_checked: boolean
  is_urgent: boolean
  is_favorite: boolean
  added_by: string | null
  added_by_email: string | null
  checked_by: string | null
  checked_by_email: string | null
  checked_at: string | null
  created_at: string
}

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string }

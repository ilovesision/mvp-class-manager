-- =============================================
-- 공유 장보기 리스트 마이그레이션 v1.0
-- Supabase SQL Editor에서 전체 실행
-- =============================================

-- 1. 테이블 생성
-- =============================================

create table if not exists groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  invite_code text not null unique,
  owner_id    uuid references auth.users(id) on delete cascade not null,
  created_at  timestamptz default now() not null
);

create table if not exists group_members (
  id        uuid primary key default gen_random_uuid(),
  group_id  uuid references groups(id) on delete cascade not null,
  user_id   uuid references auth.users(id) on delete cascade not null,
  joined_at timestamptz default now() not null,
  unique(group_id, user_id)
);

create table if not exists items (
  id               uuid primary key default gen_random_uuid(),
  group_id         uuid references groups(id) on delete cascade not null,
  name             text not null,
  quantity         integer default 1 not null,
  price            integer,
  is_checked       boolean default false not null,
  is_urgent        boolean default false not null,
  is_favorite      boolean default false not null,
  added_by         uuid references auth.users(id) on delete set null,
  added_by_email   text,
  checked_by       uuid references auth.users(id) on delete set null,
  checked_by_email text,
  checked_at       timestamptz,
  created_at       timestamptz default now() not null
);

-- 2. RLS 활성화
-- =============================================

alter table groups        enable row level security;
alter table group_members enable row level security;
alter table items         enable row level security;

-- 3. 헬퍼 함수 (무한 재귀 방지)
-- =============================================

create or replace function get_my_group_ids()
returns setof uuid
language sql
security definer
stable
as $$
  select group_id from group_members where user_id = auth.uid()
$$;

-- 4. RLS 정책
-- =============================================

-- groups: 멤버이면 조회 가능
create policy "groups_select" on groups
  for select
  using (id = any(get_my_group_ids()));

-- groups: 오너는 전체 관리
create policy "groups_owner_all" on groups
  for all
  using (owner_id = auth.uid());

-- group_members: 내 그룹의 멤버 목록 조회
create policy "members_select" on group_members
  for select
  using (group_id = any(get_my_group_ids()));

-- group_members: 본인만 참여 가능 (초대 코드 검증은 Server Action에서)
create policy "members_insert" on group_members
  for insert
  with check (user_id = auth.uid());

-- group_members: 본인만 탈퇴 가능
create policy "members_delete" on group_members
  for delete
  using (user_id = auth.uid());

-- items: 그룹 멤버는 조회 가능
create policy "items_select" on items
  for select
  using (group_id = any(get_my_group_ids()));

-- items: 그룹 멤버는 추가 가능
create policy "items_insert" on items
  for insert
  with check (group_id = any(get_my_group_ids()) and added_by = auth.uid());

-- items: 그룹 멤버는 수정 가능 (체크/즐겨찾기/긴급 토글)
create policy "items_update" on items
  for update
  using (group_id = any(get_my_group_ids()));

-- items: 추가한 사람만 삭제 가능
create policy "items_delete" on items
  for delete
  using (added_by = auth.uid());

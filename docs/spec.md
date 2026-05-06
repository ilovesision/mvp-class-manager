# 공유 장보기 리스트 — 스펙 문서

## 1. 문제 정의

장보기 목록을 같이 사는 사람들과 공유할 방법이 없어서 중복 구매하거나 빠뜨리는 문제.

- 룸메이트 A가 우유를 샀는데 B도 사 오는 상황
- 카카오톡으로 공유하면 누가 샀는지 확인이 안 됨
- 메모장은 공유가 안 되고, 공유 앱은 너무 복잡함

**핵심 가설**: 장보기 목록을 실시간으로 공유하고 "누가 샀는지"를 표시하면 중복 구매와 누락을 줄일 수 있다.

---

## 2. 타겟 사용자

- **룸메이트**: 생필품을 나눠서 사야 하는 상황
- **가족**: 부모/자녀 간 장보기 분담
- **커플**: 함께 사는 두 사람이 역할 분담

공통점: 같은 공간에 살며 장보기를 분담하지만, 항상 같이 장을 보지는 않음.

---

## 3. 핵심 기능

| # | 기능 | 설명 |
|---|---|---|
| 1 | 아이템 CRUD | 이름, 수량, 가격 입력 / 수정 / 삭제 |
| 2 | 구매 체크 | 아이템 체크 시 구매자 이름 자동 기록 |
| 3 | 그룹 공유 | 6자리 초대 코드로 같은 리스트 접근 |
| 4 | 가격 합계 | 미구매 아이템 기준 예상 금액 자동 계산 |
| 5 | 추가자·구매자 표시 | "홍길동 추가", "김철수 구매" 표시 |
| 6 | 즐겨찾기·긴급 표시 | 자주 사는 것 별표, 급한 것 빨간 배지 |

---

## 4. 사용자 흐름

```
1. 회원가입 (/signup)
   이메일 + 비밀번호로 계정 생성

2. 로그인 (/login)
   인증 후 /groups 으로 이동

3. 그룹 생성 (/groups)
   그룹 이름 입력 → 6자리 초대 코드 자동 생성

4. 초대 코드 공유
   코드 복사 버튼 → 룸메이트에게 전달

5. 룸메이트 참여
   /groups 에서 초대 코드 입력 → 같은 리스트 접근

6. 아이템 추가 (/list/[groupId])
   이름 / 수량 / 가격 / 긴급 여부 입력 후 추가

7. 장보면서 체크
   아이템 클릭 → 체크 + 구매자 이름 기록

8. 예산 확인
   상단 통계 바에서 미구매 수량 / 예상 금액 확인
```

---

## 5. 데이터 구조

### `groups`
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid PK | |
| name | text | 그룹 이름 |
| invite_code | text UNIQUE | 6자리 랜덤 코드 |
| owner_id | uuid FK → auth.users | 생성자 |
| created_at | timestamptz | |

### `group_members`
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid PK | |
| group_id | uuid FK → groups | |
| user_id | uuid FK → auth.users | |
| joined_at | timestamptz | |

### `items`
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid PK | |
| group_id | uuid FK → groups | |
| name | text | 아이템 이름 |
| quantity | integer | 수량 (기본 1) |
| price | integer nullable | 단가 (원) |
| is_checked | boolean | 구매 완료 여부 |
| is_urgent | boolean | 긴급 여부 |
| is_favorite | boolean | 즐겨찾기 여부 |
| added_by | uuid | 추가한 유저 ID |
| added_by_email | text | 추가한 유저 이메일 (표시용) |
| checked_by | uuid nullable | 구매한 유저 ID |
| checked_by_email | text nullable | 구매한 유저 이메일 (표시용) |
| checked_at | timestamptz nullable | 구매 시각 |
| created_at | timestamptz | |

**RLS 전략**: `get_my_group_ids()` security definer 함수로 무한 재귀 방지. 그룹 멤버만 해당 그룹의 items 조회·수정 가능. 삭제는 추가한 사람만 가능.

---

## 6. API 설계 (Server Actions)

### groups.ts
| 함수 | 동작 |
|---|---|
| `getMyGroups()` | 내가 속한 그룹 목록 반환 |
| `createGroup(formData)` | 그룹 생성 + 자동 참여 |
| `joinGroup(formData)` | 초대 코드로 그룹 참여 |
| `getGroup(groupId)` | 단일 그룹 조회 (멤버 여부 확인 포함) |

### items.ts
| 함수 | 동작 |
|---|---|
| `getItems(groupId)` | 그룹 아이템 전체 조회 |
| `addItem(groupId, formData)` | 아이템 추가 |
| `toggleCheck(itemId, groupId, current)` | 구매 완료 토글 |
| `toggleFavorite(itemId, groupId, current)` | 즐겨찾기 토글 |
| `toggleUrgent(itemId, groupId, current)` | 긴급 토글 |
| `deleteItem(itemId, groupId)` | 아이템 삭제 |

### auth.ts
| 함수 | 동작 |
|---|---|
| `login(formData)` | 이메일 로그인 |
| `signup(formData)` | 회원가입 |
| `logout()` | 로그아웃 |
| `getUser()` | 현재 유저 반환 |

---

## 7. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | Next.js 16 (App Router) | Server Actions으로 별도 API 서버 없이 구현 |
| BaaS | Supabase | Auth + PostgreSQL + RLS 한 번에 제공 |
| UI | shadcn/ui + Tailwind CSS | 빠른 컴포넌트 조합, 커스터마이징 용이 |
| 배포 | Vercel | Next.js 공식 지원, 환경변수 설정 간단 |

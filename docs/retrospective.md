# MVP Class Manager — 과제 회고

> 작성일: 2026-05-05
> 프로젝트: 수강생 관리 서비스 (Next.js 16 + Supabase + shadcn/ui)
> 배포: https://mvp-class-manager.vercel.app/

---

## 사전 메모

git 이력이 없다. 프로젝트를 ZIP으로 받아 작업했기 때문에 `git log`로 커밋 단위 회고가 불가능했다. 아래 내용은 최종 코드베이스와 대화 기록을 기반으로 작성했다.

---

## 1. 기능적 회고

`docs/spec-class-manager.md` 기준으로 정리했다. (파일명이 `docs/spec.md`가 아니라 `docs/spec-class-manager.md`임 — 작업 중 혼동이 있었다.)

| 기능 | 스펙 | 구현 상태 | 비고 |
|------|------|---------|------|
| 이메일/비밀번호 로그인 | O | ✅ 구현 | `login/page.tsx` — browser client 직접 호출 (`src/lib/actions/auth.ts`는 dead code, 미연결) |
| 이메일 회원가입 + 인증 메일 | O | ✅ 구현 | 가입 후 이메일 인증 필요 |
| 강사/수강생 역할 구분 | O | ✅ 구현 | Supabase `app_metadata.role` 활용 |
| 수업 생성/수정/삭제 | O | ✅ 구현 | `src/lib/actions/class.ts` |
| 초대 코드 자동 생성 | O | ✅ 구현 | 6자리 랜덤 대문자+숫자 |
| 초대 코드로 수업 등록 | O | ✅ 구현 | `joinClassByCode()` |
| 수강생 목록 조회 | O | ✅ 구현 | `StudentList.tsx` |
| 수강생 활성/비활성 토글 | O | ✅ 구현 | `updateEnrollmentStatus()` |
| **수강생 삭제(kick)** | O | ❌ 미구현 | `deleteEnrollment()` 없음, UI 버튼 없음 |
| 공지 CRUD | O | ✅ 구현 | `NoticeList.tsx` + `post.ts` |
| QnA 질문/답변 | O | ✅ 구현 | `QnAList.tsx`, 답변 1개 제한 |
| 강사 대시보드 (수업별 수강생 수, 미답변 QnA 수) | O | ⚠️ 부분 구현 | `ClassWithStats` 타입 정의만 있고 대시보드에서 미사용 — 카드에 숫자가 안 보임 |
| 수강생 대시보드 (최신 공지 요약) | O | ⚠️ 부분 구현 | 수업 카드에 최신 공지 없음 |
| 라우트 보호 (미로그인 → /login 리다이렉트) | O | ✅ 작동 (단, 방식이 다름) | 5개 페이지가 Server Component에서 개별 보호. `src/proxy.ts`는 미연결 dead code. |
| Zod 폼 유효성 검사 | O (스펙 암묵적 요구) | ❌ 미구현 | 폼이 raw `FormData` 기반, Zod 미사용 |
| 출결 관리 | MVP 제외 | — | 스펙에서 명시적으로 제외 |
| 파일 첨부 | MVP 제외 | — | 스펙에서 명시적으로 제외 |

**추가된 것 (스펙 외):**
- `CopyButton.tsx` — 초대 코드 클립보드 복사 버튼 (UX 개선)
- `ActionResult<T>` 제네릭 타입 — Server Action 응답 타입을 일관되게 통일

---

## 2. 기술적 회고

### 작동하는 것

- **페이지 레벨 인증 보호**: 5개 페이지(`/`, `/dashboard`, `/classes/new`, `/classes/[id]`, `/classes/[id]/edit`)가 각각 Server Component에서 `createClient()` + `redirect()`로 비로그인/권한 없음을 처리한다. grep으로 확인함.
- **CRUD 전체**: `classes` (생성/수정/삭제/조회), `enrollments` (초대코드 등록, 상태 토글), `posts` (공지/QnA 생성·수정·삭제·조회) — Server Action 기반.
- **역할 기반 분기**: 강사/수강생 대시보드 분리, 수업 상세에서 강사 전용 탭(수강생 관리, 공지 작성 등) 조건부 렌더링.

---

### Dead code 3개 — 같은 원인, 다른 증상

세 곳 모두 "설계는 됐는데 실제 코드와 연결되지 않은" 상태로 남겨뒀다. 내가 코드 전체를 grep으로 검증하지 않고 받아들인 결과다.

| Dead code | 의도된 역할 | 실제 작동하는 대체 구현 | 왜 안 연결됐나 |
|---|---|---|---|
| `src/proxy.ts` | Next.js 미들웨어로 모든 라우트를 일괄 보호 (요청 1회) | 각 페이지 Server Component의 `createClient()` + `redirect()` | **추측**: `middleware.ts`로 파일명을 바꾸거나 import해야 한다는 걸 검증 없이 넘겼다. `proxy`라는 파일명만 보고 연결된 줄 알았다. |
| `src/lib/actions/auth.ts` 전체 (`login` / `signup` / `logout` / `getUser` / `isInstructor`) | 인증 로직을 Server Action으로 중앙화 | `login/page.tsx`, `signup/page.tsx`, `Header.tsx` 각각 browser client `createClient()`를 직접 호출 | **추측**: 먼저 Server Action으로 설계 후 페이지를 Client Component로 바꾸면서 browser client 방식으로 다시 짰고, 구버전 파일을 삭제하지 않은 것으로 보인다. 현재도 파일에 남겨둔 상태. |
| `ClassWithStats` 타입 (`enrollment_count`, `unanswered_qna_count`) | 대시보드 수업 카드에 수강생 수·미답변 QnA 수 표시 | 없음 — 대시보드는 `Class` 타입만 쓰고, 집계 쿼리도 없음 | **추측**: 스펙에 있어서 타입을 먼저 정의했지만, 집계 쿼리 작성과 UI 연결까지 완료하지 못한 채 넘어갔다. |

---

### 인증 구현의 일관성 부재

현재 코드에는 두 가지 인증 방식이 혼재한다.

- **페이지 보호**: Server Component → `createServerClient()` (서버 쿠키 스토어 직접 읽기)
- **로그인 / 회원가입 / 로그아웃**: Client Component → `createBrowserClient()` (브라우저 쿠키 읽기)

이 혼재는 세션 동기화 타이밍 문제를 만든다. `login/page.tsx`와 `Header.tsx`에서 `router.push()` 후 `router.refresh()`를 명시적으로 호출하는 코드가 있는데, 이게 브라우저 세션을 서버 렌더링에 반영시키기 위한 우회책이다. 항상 안정적이라는 보장은 없고, Server Action으로 통일했다면 이 문제가 발생하지 않았을 것이다. `src/lib/actions/auth.ts`가 그 의도로 만들어진 파일인데, 연결하지 않고 두 방식을 병행했다.

---

### 내가 직접 설명할 수 있는 코드

핵심 파일 5개에 대해 면접식 질문을 받았다. 5개 중 1개만 바로 답할 수 있었다.

**설명할 수 있는 것:**

- **`src/proxy.ts`가 dead code인 이유**: `middleware.ts`가 없으면 Next.js가 이 파일을 미들웨어로 인식하지 않는다. 어디서도 import되지 않고, Next.js도 읽지 않는다.

**설명 못 한 것 (이해가 필요한 부분):**

- `createServerClient` vs `createBrowserClient` 차이 — 서버/브라우저 쿠키 스토어를 각각 읽는다는 것, 혼용하면 세션 타이밍 문제가 생긴다는 것을 몰랐다.
- `params`가 `Promise<{ id: string }>`인 이유 — Next.js 15+에서 Streaming SSR 대응으로 비동기로 바뀐 것을 몰랐다.
- `joinClassByCode()`의 동작 순서 — 코드를 열어봤지만 Supabase 호출 횟수(4번)를 세지 못했다.
- `requireInstructor()`가 왜 존재하는지 — 중복 인증 코드를 한 곳에 모으기 위한 패턴인 것을 몰랐다.

---

### AI가 짰지만 아직 완전히 이해 못한 부분

**1. `getEnrollments()`의 Supabase foreign table join 문법**

```ts
.select('*, users:user_id(email)')
```

`users:user_id`가 "FK 컬럼 `user_id`로 참조되는 테이블을 `users`라는 별칭으로 조인"이라는 의미인지 확실하지 않다. 결과 row를 `(row.users as { email: string } | null)?.email`로 수동 타입 단언하는 이유도 — Supabase 타입 생성기(`supabase gen types`)를 쓰면 이 단언이 필요 없어진다는 건 알지만, 왜 지금 이 구조가 필요한지 설명하라면 자신 없다.

**2. `revalidatePath()`의 캐시 무효화 범위**

`revalidatePath('/classes/${classId}')` 호출 시 정확히 무엇이 재실행되는지 모른다. 해당 경로의 Server Component 전체가 재렌더링되는 건지, Next.js 내부 fetch 캐시 특정 항목만 무효화되는 건지. 동작은 확인했지만 "왜 작동하는가"를 설명하라면 자신 없다.

**3. `src/proxy.ts`의 쿠키 이중 설정 패턴**

```ts
cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
supabaseResponse = NextResponse.next({ request })
cookiesToSet.forEach(({ name, value, options }) =>
  supabaseResponse.cookies.set(name, value, options)
)
```

request와 response 양쪽에 쿠키를 써야 하는 이유가 뭔지 이해하지 못했다. Supabase SSR 문서에서 가져온 패턴인데, 요청 객체에 쓰는 것과 응답 객체에 쓰는 것이 각각 어떤 역할을 하는지 설명하라면 막힌다.

---

### Next.js 16 / React 19에서 새로 배운 것

**1. 미들웨어 없이 페이지 레벨 가드로도 보호는 된다 — 단, trade-off가 있다**

Server Component에서 `getUser()` + `redirect()`로 각 페이지를 개별 보호하는 방식은 기능상 작동하지만, 페이지마다 Supabase에 별도 인증 요청이 발생한다. 미들웨어는 요청 1회로 모든 라우트를 처리하므로 더 효율적이다. 이 프로젝트처럼 5개 페이지에 인증 코드가 각각 들어간 건 미들웨어와 기능은 같지만 비용이 더 든다.

**2. Server Component에서 Supabase 호출 vs Client에서 직접 호출의 차이**

`createServerClient()`는 서버의 쿠키 스토어를 읽어 세션을 검증하고, `createBrowserClient()`는 브라우저 쿠키를 읽는다. 같은 로그인 세션이라도 호출 경로가 달라서 혼용하면 서버 렌더링 시점에 세션이 없어 보이는 타이밍 문제가 생긴다. 이 프로젝트에서 로그인 후 `router.refresh()`를 쓰는 게 그 증거다.

**3. `params`가 Promise가 된 건 타입 변경이 아니라 렌더링 아키텍처 변경이다**

Next.js 16에서 `{ params: { id } }` 패턴이 `{ params: Promise<{ id }> }`로 바뀐 건 단순 API 변경이 아니다. 동적 라우트 파라미터를 비동기로 분리함으로써 Streaming SSR에서 params 결정 타이밍을 유연하게 한 결과다. "await 붙이는 규칙"으로만 외우면 다음 버전에서 또 놓친다. — **추측 포함**: Streaming SSR과의 직접 연관은 공식 문서 확인 없이 추론한 것.

---

## 3. 사용성 회고

### 실제로 다른 사람이 써볼 만한가

"강사 혼자 쓰는 도구"라는 전제에서는 쓸 만하다. 수업 생성 → 초대 코드 공유 → 수강생 가입 → QnA 흐름은 막히는 곳 없이 동작한다. 다만 처음 쓰는 사람에게 설명 없이 넘기면 "초대 코드를 어디서 입력하는지"를 못 찾을 가능성이 높다. 온보딩이 없다.

### 부족한 점과 다음 버전에서 고치고 싶은 것 3가지

1. **`src/proxy.ts` 정리 + 미들웨어로 전환**
   라우트 보호는 페이지 레벨 Server Component 가드로 현재 작동 중이다. 하지만 `src/proxy.ts`가 dead code로 남아 있어 혼란스럽다. `middleware.ts`로 전환하면 인증 요청을 페이지마다 중복 발생시키지 않고 한 곳에서 처리할 수 있다. 지금 당장 고쳐야 할 버그는 아니지만 코드 명확성을 위해 정리할 필요가 있다.

2. **수강생 삭제(kick) + Zod 유효성 검사 추가**
   `deleteEnrollment()` Server Action과 `StudentList`의 삭제 버튼이 빠졌다. 또 모든 폼이 raw `FormData`를 쓰는데 Zod 스키마로 유효성 검사를 통일하면 에러 처리가 훨씬 깔끔해진다.

3. **대시보드 수치 표시**
   `ClassWithStats` 타입에 `enrollment_count`와 `unanswered_qna_count` 필드가 있는데 대시보드 카드에 표시되지 않는다. 강사 입장에서 대시보드의 핵심 정보인데 빠져있다. Supabase에서 집계 쿼리를 추가하거나 뷰를 만들면 된다.

---

## 4. AI 협업 회고

과제 평가 항목에 포함된 부분이라 정직하게 씀.

### 잘 됐던 프롬프트 패턴

**1. "계획 먼저, OK하면 코드 시작" 패턴**
> "구현 계획을 번호 매긴 리스트로 보여줘. 내가 OK하면 그때 코드 작성 시작."

계획 단계에서 방향을 수정할 수 있어서 불필요한 코드가 생기지 않았다. AI가 바로 코드를 쏟아내면 검토 비용이 크다 — 이 패턴이 그걸 막는다.

**2. "추측 금지 + 가설 → 검증 → fix 순서" 패턴**
> "추측으로 고치지 말고, 에러 후보 원인 3가지 가설 → 검증 방법 → 가장 가능성 높은 것부터 fix."

AI가 확신 없이 코드를 바꾸는 것을 방지했다. 실제로 이번 대화에서 에러 메시지가 없는 상태에서 "에러 메시지를 먼저 줘"라고 멈춘 것도 이 패턴 덕분이다.

### 안 됐던 프롬프트 패턴

**1. 존재하지 않는 파일을 전제로 깔고 시작하기**
> "스펙은 `docs/spec.md`에 정의된 `students` 테이블을 사용해."

`docs/spec.md`는 없었고, `students` 테이블도 없었다. AI가 그대로 따라가면 없는 파일을 만들거나 잘못된 전제 위에 코드를 짤 수 있다. 이번엔 AI가 먼저 확인해서 막았지만, 항상 그러리라는 보장은 없다. 파일명과 테이블명은 실제로 확인하고 프롬프트에 써야 한다.

**2. 플레이스홀더를 채우지 않고 제출하기**
> "https://... 에서 [발생한 에러 메시지나 이상 동작을 여기에 붙여넣기] 가 발생했어."

에러 내용 없이 디버깅 요청을 하면 AI가 할 수 있는 게 없다. 템플릿 형식의 프롬프트를 쓸 때는 플레이스홀더를 반드시 실제 내용으로 채워야 한다. 당연한 말이지만 실제로 한 번 그대로 보냈다.

---

## 변경 이력

| 날짜 | 내용 |
|------|------|
| 2026-05-05 | 최초 작성 |
| 2026-05-05 | 기술적 회고 전면 재작성 — grep/find 검증 결과 반영 (dead code 3개 확인, 인증 혼재 분석, 기능적 회고 표 오류 2곳 수정) |

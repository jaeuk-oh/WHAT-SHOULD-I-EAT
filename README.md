# 냉털메이트 🧊

영수증만 올리면, 오늘 뭐 먹을지 정해드려요. 냉장고 재료 관리 + AI 레시피 추천 서비스.

"내가 가진 재료로 뭘 만들 수 있나"는 규칙으로 못 푼다. 재료 조합의 경우의 수가 무한하고,
같은 재료라도 사용자 요청("매운 거", "빨리 되는 거")에 따라 답이 달라진다. 그래서 이 부분만
생성형 모델에 맡기고, 나머지(재고 관리, 사용량 집계, 결제 없음)는 전부 코드로 처리한다.

- **제품 정의** (누가·왜 쓰는가, 기능 우선순위): [`docs/PRODUCT.md`](docs/PRODUCT.md)
- **런칭 계획** (아키텍처, 블로커, 체크리스트): [`docs/LAUNCH_PLAN.md`](docs/LAUNCH_PLAN.md)
- **운영 런북** (장애 대응, 배포): [`docs/RUNBOOK.md`](docs/RUNBOOK.md)
- **트러블슈팅 기록**: [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md)

## 기능

- **구글 로그인** — Firebase Auth. 카카오톡·인스타 인앱 브라우저에서는 리다이렉트 방식으로 자동 폴백.
  로그인 전 화면은 냉장고 문을 스와이프해서 여는 제스처로도 로그인을 시작할 수 있음(버튼도 그대로 남아있음)
- **영수증 인식** — 사진을 올리면 NVIDIA NIM 비전 모델이 식재료·수량·카테고리·예상 보관일수를 추출
- **재료 관리** — Firestore 실시간 동기화, 검색, 카테고리 필터, 유통기한 D-day와 안전/경고/긴급 상태 배지
- **소진 기록** — "다 먹었어요 / 버렸어요"를 구분해 기록하고, 이번 달 소진율을 리포트로 보여줌 (`users/{uid}/log`)
- **AI 레시피 추천** — 임박 재료 우선, 자유 프롬프트/카테고리 필터/재추천, 대체 재료 안내.
  카드마다 **재료 커버리지**("내 재료 4개 사용 · 대파만 있으면 돼요")를 보여주고 재료순/빠른순/쉬운순 정렬 지원.
  프롬프트에 "실존하는 요리만, 가진 재료를 최대한 활용, 영어 섞지 말 것" 규칙을 명시하고, 응답이 와도
  서버에서 한 번 더 missingIngredients 적은 순으로 재정렬해 모델이 지시를 놓쳐도 결과가 크게 어긋나지 않게 함.
  "한국어만" 규칙은 프롬프트만으로는 확률적으로 다시 뚫릴 수 있어서, `api/_core.ts`가 파싱된 응답의
  title·warning·tags·재료명 등에 로마자가 섞여 있는지 정규식으로 구조적으로 검사한다 — title에 섞이면
  그 레시피를 통째로 버리고, warning처럼 대체 가능한 필드는 안전한 한국어 문구로, tags·재료명처럼 낱개
  삭제가 무방한 배열은 그 항목만 제거한다(NVIDIA API 실호출로 "soon-to-be 사용권장" 같은 로마자 섞임이
  실제로 걸러지는 것까지 확인함 — recipe-detail·영수증 인식에도 같은 원칙을 적용)
- **레시피 로딩 애니메이션** — 추천을 기다리는 동안 냄비에서 재료가 보글보글 끓는 SVG 애니메이션 표시.
  냉장고에서 곧 상하는(또는 가진) 재료의 카테고리 아이콘이 실제로 냄비 안에서 움직임
- **단계별 조리법** — 필요한 재료와 분량, 3~8단계 조리 순서, 단계별 체크
- **레시피 영상** — YouTube Data API로 실제 요리 영상을 찾아 점수 상위 2개를 공식 임베드로 재생. AI가 *무엇을* 만들지 정하고, 영상이 *어떻게* 만드는지 보여준다
- **커뮤니티/셀럽 레시피** — Firestore `recipes` 컬렉션, 중복 불가 좋아요
- **요리 완료 → 재료 자동 소진** — 조리법 화면에서 "다 만들었어요"를 누르면 쓴 재료를 냉장고에서 정리
- **임박 재료 알림** — 알림을 켠 유저의 D-1 이하 재료를 매일 알림함(벨 아이콘)에 쌓음 (Vercel Cron)
- **저장한 레시피** — `users/{uid}/saved`에 스냅샷 저장 (AI 레시피는 조리법까지 저장)
- **하단 탭바** — 냉장고/레시피/저장 세 화면을 오가는 고정 내비게이션. 조리법 상세·영수증·설정 등 서브 화면에서는 숨김
- **선택 재료로 추천받기** — 홈 화면 "내 재료" 리스트에서 재료를 여러 개 터치해서 고르면
  "선택한 N개로 추천받기" 버튼이 뜨고, 그 재료들만으로 AI 추천을 새로 받아옴
- **냉장고 입장 트랜지션(3D)** — 로그인 직후 문을 열면(스와이프 또는 "들어가기" 버튼) `three.js`/
  `@react-three/fiber`로 만든 실제 3D 문이 경첩을 축으로 열리고, 문이 다 열리면 카메라가 안쪽으로
  밀고 들어가며(dolly-in) 화면이 밝게 번쩍인 뒤 그 자리에서 홈 화면이 드러남. 디자인은 `tests/ref_1.png`
  (두 짝 문 + 웃는 얼굴 캐릭터 참고 이미지)를 기준으로 함. 로그인 전 화면 번들에 영향 없게
  `React.lazy`로 지연 로드(three 관련 코드는 문을 실제로 열 때만 받아옴, gzip 약 252KB)
- **홈 화면 추천 레시피 미리보기** — 이미 받아온 추천 캐시를 재사용해 카드 2개를 보여줌(별도 API 호출 없음)
- **의견 보내기** — 화면 어디서든 뜨는 플로팅 버튼. 처음 제출하면 그 자리에서 일일 사용 한도 보너스를 지급(추천·조리법 +20회, 영수증 인식·유튜브 검색 +10회, `users/{uid}.feedbackRewardGranted`로 1회만 보장)
- **PWA** — 홈 화면 설치, 재방문 시 즉시 로딩

## 아키텍처

```
브라우저 (Vite + React SPA, react-router)
 ├─ Firebase Auth / Firestore ── 직접 연결 (firestore.rules로 보호)
 └─ /api/* (Vercel Functions) ── 토큰 검증 → 쿼터 게이트 → NVIDIA NIM
      ├─ POST /api/receipt-scan       영수증 이미지 → 재료 목록      (하루 30회)
      ├─ POST /api/recommend          재료 목록 → 레시피 추천        (하루 60회)
      ├─ POST /api/recipe-detail      레시피 이름 → 단계별 조리법    (하루 60회)
      ├─ POST /api/youtube-recipes    레시피 이름 → 유튜브 영상      (하루 40회, 7일 캐시)
      ├─ POST /api/account-delete     회원 탈퇴 (데이터 + 계정 삭제) (하루 5회)
      ├─ POST /api/feedback           의견 저장 + 최초 1회 이용권 지급        (하루 10회)
      └─ GET  /api/cron/expiry-notify 매일 실행, 임박 재료를 알림함에 적재 (Vercel Cron)
```

모든 요청형 API는 `api/_utils.ts`의 `guard()`를 통과한다: **POST 검사 → Firebase ID 토큰 검증(`jose`) → 사용량 차감**.
사용량 카운터는 Firestore `usage/{uid}`에 Admin SDK 트랜잭션으로 기록하며, 클라이언트는 읽기만 가능하다.
NVIDIA API 키는 서버에만 존재한다.

`api/_core.ts`는 [NVIDIA NIM](https://build.nvidia.com)의 OpenAI 호환 엔드포인트(`integrate.api.nvidia.com`)를
`openai` SDK로 호출한다(`baseURL`만 바꿔치기). 텍스트 추천/조리법은 `nvidia/nemotron-3.5-lightning-30b-a3b`,
영수증 인식은 비전-언어 모델 `nvidia/nemotron-nano-12b-v2-vl`을 쓴다(둘 다 `.env.example` 참고, 환경변수로 교체 가능).
**NVIDIA NIM은 OpenAI의 `response_format: json_schema` 같은 구조화 출력을 지원하지 않는다** — 대신
시스템 프롬프트에 JSON 형식을 명시하고, 응답에서 JSON 부분만 골라 파싱한 뒤 누락 필드를 기본값으로 채운다
(`_core.ts`의 `extractJson`). 스키마가 강제되지 않으므로 프롬프트를 고치면 이 파싱/기본값 로직도 함께 확인할 것.

크론 함수는 사용자 요청 없이 `firebase-admin`(서비스 계정)으로 Firestore를 직접 읽고
`users/{uid}/notifications`에 알림 문서를 쓰며(클라이언트는 벨 아이콘으로 구독),
`CRON_SECRET` 헤더로 외부에서의 임의 호출을 차단한다.

### 왜 이런 구조인가

돈이 나가거나(NVIDIA NIM) 신뢰가 필요한 것(사용량 집계, 계정 삭제)만 서버를 거친다.
재료·저장 레시피처럼 사용자 소유 데이터는 클라이언트가 Firestore에 직접 붙고 보안 규칙으로 막는다 —
비용과 지연 모두 이쪽이 유리하다.

### 유튜브 연동에 대해

공식 **YouTube Data API v3**로 메타데이터만 가져오고, 재생은 **공식 iframe 임베드**
(`youtube-nocookie.com`)로 한다. 채널명과 원본 링크를 항상 함께 노출해 원저작자에게 트래픽이 간다.
**자막·대본을 긁어 조리법 텍스트로 복제하지 않는다** — 그건 YouTube ToS 위반이다.

무료 할당량이 하루 10,000 유닛이고 검색 1회가 100 유닛이라 **하루 100회가 상한**이다.
쿼리 단위로 Firestore `youtubeCache`에 7일간 캐시해 이 한도를 넘지 않게 한다.
사용자가 늘면 사용자별 쿼터(`api/_quota.ts`)만으로는 부족하니 전역 상한을 함께 걸어야 한다.

## 실패와 발견

### firebase-admin을 14로 올렸다가 프로덕션 API가 전부 500이 났다

PR을 병합하면서 두 브랜치가 서로 다른 `firebase-admin` 버전을 갖고 있었다. 버전 숫자만 보고
높은 쪽(`^14.2.0`)을 골랐다. 배포 후 인증이 필요 없는 `GET /api/recommend`까지 500이 났다 —
정적 페이지는 뜨는데 `/api/*`가 전부 죽은 상태였다.

`vercel logs`는 로그인이 있어야 볼 수 있어서, 로그인 없이 쓸 수 있는 두 가지로 원인을 좁혔다.
`vercel build`를 프로젝트 사본에서 실행해 실제 배포 산출물(`.vercel/output/functions/*.func`)을
만들어 그대로 로드해봤고, 임시 진단 엔드포인트를 배포해 의심 모듈들을 각각 `import()`로 시도한
결과를 JSON으로 반환하게 했다. `firebase-admin/auth`를 쓰는 엔드포인트만 죽고, 안 쓰는 크론만
살아있다는 게 드러났다.

```
ERR_REQUIRE_ESM: require() of ES Module .../jose/dist/webapi/index.js
                 from .../jwks-rsa/src/utils.js not supported
```

`firebase-admin/auth → jwks-rsa(CommonJS) → require('jose')` 경로가 있는데, `firebase-admin 14`가
끌어오는 `jwks-rsa 4.x`는 `jose ^6`(ESM 전용)을 쓴다. 13.x는 `jose ^4`(CJS 진입점 있음)를 쓴다.
`firebase-admin`을 13.10.0으로 되돌려서 해결했다. 모듈 로드 실패는 배포 후에야 일어나므로
타입체크·빌드·CI 어디에서도 안 걸렸다.

### 알림 기능이 에러 하나 없이 조용히 죽어 있었다

`firestore.rules`의 `users/{uid}` 쓰기 허용 필드 목록에 `notifyExpiry`가 없었다. 알림 토글은
`PERMISSION_DENIED`로 실패했지만 서버 로그에는 아무것도 안 남았고, 타입체크·빌드·기존 CI는
전부 통과했다 — 보안 규칙은 코드와 별도로 배포되는 산출물이라 아무도 못 잡았다.

에뮬레이터 기반 규칙 테스트 29케이스를 CI에 추가했다(`npm run test:rules`). 이 테스트가 실제로
이 클래스의 버그를 잡는지 검증하려고, 방금 고친 필드를 다시 지운 브랜치를 만들어 CI를 돌려봤다.
타입체크+빌드(`verify`) 잡은 여전히 통과했지만, 새로 추가한 `firestore-rules` 잡은
`not ok - notifyExpiry 를 켜고 끌 수 있다`로 정확히 실패했다.

### NVIDIA 모델이 답 대신 "생각"만 하다 잘렸다

OpenAI에서 NVIDIA NIM으로 옮기며 텍스트 모델로 `nvidia/nemotron-3.5-lightning-30b-a3b`를 골랐다.
첫 실제 호출에서 `max_tokens: 200`을 줬더니 `finish_reason: "length"`로 끊겼고, `content`에는
JSON 대신 "Analyze User Input... Identify Korean Dish with Tofu and Eggs..." 같은 사고 과정만
담겨 있었다.

이 모델은 기본적으로 reasoning 트레이스를 `content`에 그대로 흘려보낸다.
`chat_template_kwargs: {"enable_thinking": false}`를 추가하니 같은 요청이 11초 만에
`{"title": "두부 스크램블"}` 같은 깨끗한 JSON만 반환했다(`api/_core.ts`의 `createTextCompletion`).

### 캐러셀 스크롤바가 파이어폭스에서만 숨겨졌다

가로 스크롤 카드(홈 화면 "곧 먹어야 해요", 레시피 카테고리/정렬 탭 등 4곳)에
`style={{ scrollbarWidth: 'none' }}`만 적용해뒀다. 이 속성은 Firefox 전용이라, 실제 사용자
대부분이 쓰는 iOS Safari·Chrome에서는 스크롤바가 그대로 보여 캐러셀이 아니라 그냥 넘치는
목록처럼 보였다. 타입체크·빌드·CI 어디에도 걸리지 않는 시각적 버그라 코드를 다시 읽다가
발견했다.

`-webkit-scrollbar`까지 지우는 `.scrollbar-hide` CSS 유틸을 추가해 4곳(HomeView 2곳,
RecipeView 2곳)에 적용했다. "곧 먹어야 해요" 캐러셀에는 `snap-mandatory`와 현재 위치를
보여주는 점 인디케이터도 추가했다. 실제 iOS Safari/Chrome 기기에서 스크롤바가 사라졌는지는
아직 확인하지 못했다(한계 참고).

### 레시피 저장이 에러 하나 없이 조용히 실패하고 있었다

"알림 기능이 조용히 죽어 있었다"와 같은 클래스의 버그가 다른 필드에서 또 있었다. `firestore.rules`의
`saved` 서브컬렉션 쓰기 허용 필드(`validSaved()`)에 `title`·`source`·`time`·`difficulty`·`author`·
`tags`·`savedAt`만 있고 `servings`·`usedIngredients`·`steps`가 빠져 있었다. 그런데 실제 저장 코드
(`saveRecipe` in `src/lib/db.ts`)는 AI 레시피를 저장할 때 이 세 필드를 같이 쓴다 — `servings`는
AI 레시피에 항상 있는 값이라, **AI 레시피 저장이 사실상 전부 `PERMISSION_DENIED`로 거부되고
있었다**. 타입체크·빌드·기존 CI 전부 통과했고 서버 로그도 남지 않는다(보안 규칙은 코드와 별도로
배포되는 산출물이라서). 허용 필드 목록에 세 필드와 타입 검증을 추가해 고쳤다(2026-08-25) — 같은
실수가 반복된 걸 보면, 저장 문서에 필드를 추가할 때마다 `firestore.rules`도 같이 봐야 한다는 걸
이제는 체크리스트로 만들어야 할 것 같다.

### 가상 냉장고 뷰를 만들었다가 하루 만에 없앴다

홈 화면 "내 재료"를 리스트 대신 냉장고 모양(미니/일반/양문형)으로 보여주는 토글을 만들어 배포까지
했는데, 만들고 나서 다시 보니 실제로 쓸모가 없다는 판단이 들어(재료를 훑어보는 데는 리스트가 더
빠르고, 냉장고 일러스트는 재료 개수가 늘수록 오히려 한눈에 안 들어옴) 하루 만에 걷어냈다. 다만
그 기능이 갖고 있던 진짜 쓸모 있는 부분 — 재료를 여러 개 선택해서 그것들만으로 AI 추천을 다시
받는 것 — 은 리스트 뷰에 그대로 옮겨 살렸다. 화면·상태·DB 필드(`fridgeType`)·보안 규칙까지
관련 코드를 전부 되돌렸다(죽은 설정 옵션을 남겨두지 않는다는 원칙).

### 3D 냉장고를 브라우저 자동화로 검증하려다 rAF가 아예 안 도는 걸 발견했다

냉장고 입장 트랜지션을 CSS 3D에서 react-three-fiber(실제 WebGL 3D)로 바꾼 뒤, 이전에 CSS/SVG
애니메이션(냄비, 가상 냉장고 등)을 확인했던 것과 같은 방식 — 로그인 없이 컴포넌트만 임시 페이지에
띄워 브라우저로 스크린샷 — 으로 확인하려 했는데 화면이 완전히 비어 있었다. 처음엔 카메라 위치나
지오메트리 버그로 의심했지만, 순수 `<mesh><boxGeometry/></mesh>` + 기본 카메라로 최소 재현을 만들어도
똑같이 안 보였다. `canvas.getContext('webgl2')`로 직접 확인하니 WebGL 컨텍스트 자체는 정상 생성됐고
크기도 맞았는데, `gl.readPixels()`로 읽은 프레임버퍼는 완전히 빈 값(0,0,0,0)이었다 — 즉 그릴 게
없어서가 아니라 **애초에 한 프레임도 렌더링되지 않고** 있었다.

```js
await new Promise((resolve) => {
  let n = 0;
  function tick() { n++; if (n < 5) requestAnimationFrame(tick); else resolve(n); }
  requestAnimationFrame(tick);
});
```

이 코드가 45초 타임아웃까지 단 한 번도 안 끝났다(새 탭에서도 재현). `requestAnimationFrame`이 이
브라우저 자동화 탭에서는 전혀 발화하지 않는다는 뜻이다. react-three-fiber의 렌더 루프는 rAF
기반이라 아무리 씬이 맞아도 그려질 수가 없었다 — 반면 이전에 확인했던 애니메이션들은 CSS
transition이나 Web Animations API(Framer Motion이 기본으로 씀) 기반이라 rAF 없이도 컴포지터
스레드에서 알아서 돌아갔던 것뿐이다. **결론: 이 자동화 경로로는 rAF에 의존하는 애니메이션(캔버스,
WebGL, `requestAnimationFrame`을 직접 쓰는 라이브러리)을 검증할 수 없다.** 다음에 비슷한 걸 만들 때
이 경로로 스크린샷이 비어 있어도 코드가 틀렸다고 바로 단정하지 말고 이 한계부터 의심할 것.

대신 코드 리뷰와 손으로 회전 행렬을 다시 계산해 검증하는 쪽으로 방향을 바꿨고, 그 과정에서 실제
버그 두 개를 찾았다: 드래그로 여는 방향과 버튼 트리거 애니메이션의 회전 부호가 반대였던 것(릴리즈
시 문이 반대로 튀었을 것), 얼굴이 문 중심이 아니라 경첩 pivot 원점에 그려져 있던 것.

## 실제 검증

- `recommendRecipes` / `getRecipeDetail` / `scanReceiptImage` 세 함수를 `NVIDIA_API_KEY`로 직접
  호출해 확인했다. 임박 재료(D-1) 우선순위, 재료 커버리지, 조리법 단계·팁이 프롬프트대로 나왔다.
- 프로덕션 배포 후 런북 스모크 테스트: `GET /` → 200, `GET /api/*` → 405, `POST /api/*`(미인증)
  → 401, `GET /api/cron/expiry-notify`(무인증) → 503.
- 보안 규칙 회귀 테스트 29케이스가 CI의 `firestore-rules` 잡에서 통과한다.
- 영수증 인식은 API 배선(base64 이미지 전달, JSON 파싱, 빈 결과 처리)만 확인했다 — 실물 영수증
  정확도는 아직 안 봤다(아래 한계 참고).

## 한계

- 영수증 인식(NVIDIA 비전 모델)의 실물 정확도를 아직 확인하지 않았다. 작은 글씨가 많은 실제
  한국 영수증에서 얼마나 정확한지는 배포 후 실사용으로 확인해야 한다.
- 개인정보처리방침의 운영자명·사업장 주소·시행일이 아직 플레이스홀더다.
- `CRON_SECRET`을 등록하지 않아 임박 재료 알림 크론이 의도적으로 비활성(503) 상태다.
- NVIDIA NIM은 구조화 출력(json schema)을 지원하지 않아, 응답 스키마가 프롬프트 텍스트로만
  강제된다. 모델을 바꾸면 파싱(`extractJson`)이 깨질 수 있다.
- 모바일 UX 변경(영상 개수 축소, 캐러셀 스크롤바 숨김, 점 인디케이터, 로딩 애니메이션)은
  타입체크·빌드·`vite preview` 정적 서빙까지만 확인했다. 스크린샷 가능한 브라우저 도구가 없어
  실제 모바일 뷰포트에서 스크롤바가 사라졌는지, 점 인디케이터가 스크롤 위치와 맞게 움직이는지는
  실기기로 확인하지 못했다.
- 하단 탭바·재고 상태 배지·홈 화면 추천 미리보기·조리 순서 타임라인은 타입체크·빌드와 로그인 전
  화면(로그인 화면의 냉장고 아이콘 렌더링)까지는 브라우저로 직접 확인했다. 로그인 후 화면은 구글
  OAuth 인증이 필요해 자동화된 브라우저로 직접 확인하지 못했다 — 겹침·여백 문제가 있을 수 있다.
- GA4(Google Analytics)는 아직 측정 ID(`VITE_FIREBASE_MEASUREMENT_ID`)를 등록하지 않아 `track()`
  이벤트 로깅이 조용히 꺼져 있는 상태다.
- 구글 로그인이 반복 실패한다는 제보가 있었다. `auth/unauthorized-domain` 감지 시 안내 메시지는
  개선했지만, Firebase 콘솔의 승인된 도메인 목록에 배포 도메인이 실제로 등록돼 있는지는 콘솔
  접근 없이 코드만으로 확인하지 못했다.
- 로그인 화면의 "냉장고 문 스와이프로 로그인" 제스처(`motion/react`의 `drag`)는 실기기 터치·마우스로
  아직 확인하지 못했다. 브라우저 자동화 도구로 시도했으나 순간 점프하는 합성 드래그라 Framer Motion의
  pan 제스처 인식에 필요한 연속적 pointermove가 만들어지지 않아 검증이 안 됐다(같은 화면의 버튼 클릭
  경로는 실제로 로그인 시도 → 에러 메시지까지 정상 확인함). 코드는 프레임워크 문서 그대로의 표준
  패턴이지만, 제스처 자체는 사람이 직접 눌러봐야 한다.
- 홈 화면 재료 리스트에서 선택한 재료로 `/recipes?prompt=...`를 통해 추천을 새로 받아오는 흐름은
  코드 리뷰로만 검증했다(로그인 후 화면이라 브라우저로 직접 확인 못함).
- 레시피 저장이 안 되던 버그(위 "실패와 발견" 참고)는 `firestore.rules`를 고쳐서 해결했지만, 보안
  규칙은 코드와 별도로 Firebase 콘솔에 수동 반영해야 하는 산출물이라 **이 리포의 코드를 배포하는
  것만으로는 실제로 고쳐지지 않는다** — 콘솔에 반영해야 한다.
- 레시피 추천 프롬프트에 "실존하는 요리만", "가진 재료 최대한 활용", "영어 섞지 말 것" 규칙을 추가하고
  서버에서 결과를 재정렬하는 로직도 넣었다. 다만 "한국어만"은 프롬프트 지시라 확률적으로 다시 뚫릴 수
  있다고 보고, 파싱된 응답에서 로마자 섞임을 정규식으로 걸러내는 구조적 방어(`api/_core.ts`)를 recommend·
  recipe-detail·receipt-scan 세 곳 모두에 추가했다. NVIDIA NIM에 실제로 여러 번 호출해 확인했는데, 실제로
  한 번은 모델이 4개 레시피 전부의 warning에 로마자를 섞어 냈고 그때마다 방어 로직이 안전한 한국어 문구로
  조용히 바꿔치기하는 것까지 라이브로 확인했다 — 단, 이건 표면적인 로마자 섞임만 확정적으로 막아줄 뿐,
  레시피 자체가 이상하게 지어지는 것 같은 의미적 품질 문제까지 구조적으로 보장하진 않는다.
- 레시피 로딩 냄비 애니메이션은 로그인 없이 컴포넌트만 임시 페이지에 띄워 브라우저로 렌더링·움직임을
  직접 확인했다(스크린샷 확보). 다만 실제 추천 로딩 화면(로그인 필요) 안에서 다른 요소와 겹치거나
  레이아웃이 밀리는지는 확인하지 못했다.
- 냉장고 입장 트랜지션을 CSS 3D(가짜 원근감)에서 실제 three.js 3D 씬으로 다시 만들면서, **이번엔
  브라우저로 직접 렌더링을 확인하지 못했다** — 이 세션에서 쓴 브라우저 자동화 탭은 `requestAnimationFrame`이
  아예 발화하지 않는 환경이었다(빈 rAF 루프로 5프레임을 기다리는 테스트가 45초 타임아웃까지 한 번도
  안 돎, 새 탭에서도 재현됨). react-three-fiber의 렌더 루프는 rAF 기반이라 WebGL 컨텍스트 생성까지는
  정상인데(raw `canvas.getContext('webgl2')`로 확인) 실제로는 한 프레임도 그려지지 않았다 — 이전에
  같은 방식으로 확인했던 냄비 애니메이션·가상 냉장고 등은 CSS/Web Animations API 기반이라 rAF 없이도
  보였을 뿐, 이번 3D 씬이 유독 안 되는 게 아니라 애초에 이 검증 경로 자체가 rAF 의존 애니메이션에는
  안 통하는 환경이었던 것으로 보인다. 대신 타입체크·빌드와 문 회전 방향(경첩 위치·부호)을 손으로
  다시 계산해 검증했고, 그 과정에서 실제 버그 두 개를 발견해 고쳤다 — ① 드래그로 여는 방향과
  `triggerOpen()`이 애니메이션하는 방향의 회전 부호가 서로 반대였던 것(드래그 후 놓으면 문이 반대
  방향으로 튀었을 것), ② 얼굴이 경첩 선에 쏠려 있던 것(문 중심이 아니라 pivot 원점에 그려서 왼쪽으로
  치우쳐 보였을 것). `tests/ref_1.png`와 대조해 손잡이를 왼쪽으로, 얼굴을 냉동실(위) 문으로도 옮겼다.
  이 계산들이 실제로 맞는지, 애니메이션 속도감이 자연스러운지는 사람이 실기기로 직접 열어봐야 안다.

## 로컬 개발

```bash
npm install
cp .env.example .env   # 값 채우기
npm run dev:api        # 터미널 1: 로컬 API 서버 (:3001)
npm run dev            # 터미널 2: Vite (:3000, /api는 :3001로 프록시)
```

| 명령 | 설명 |
|---|---|
| `npm run typecheck` | 타입 체크 |
| `npm run build` | 프로덕션 빌드 |
| `npm run seed` | 공유 레시피 시드 (Admin SDK 필요) |
| `npx tsx scripts/test-scan.ts <이미지>` | 영수증 인식 단독 검증 |
| `npx tsx scripts/test-recommend.ts "<프롬프트>"` | 추천 단독 검증 |
| `npx tsx scripts/test-youtube.ts "<레시피 이름>"` | 유튜브 검색 단독 검증 |
| `python3 scripts/generate-icons.py` | PWA 아이콘·OG 이미지 재생성 |

> `VITE_FIREBASE_DATABASE_ID`는 필수다 — AI Studio가 만든 프로젝트는 비기본 Firestore 데이터베이스를 쓴다.
> 설정값은 `firebase-applet-config.json` 참고.

## 배포 (Vercel)

```bash
npx vercel link
npx vercel env add NVIDIA_API_KEY production        # .env의 값들을 각각 등록
npx vercel env add FIREBASE_SERVICE_ACCOUNT production
npx vercel --prod
```

선택 환경변수: `YOUTUBE_API_KEY` (없으면 영상 섹션만 숨겨지고 나머지는 정상 동작)

임박 재료 알림(크론)용 추가 환경변수:

- `CRON_SECRET` — 크론 엔드포인트 보호용 시크릿 (Vercel Cron이 `Authorization: Bearer` 헤더로 전달). 없으면 엔드포인트가 503으로 막힌다

필수 환경변수: `NVIDIA_API_KEY`, `FIREBASE_SERVICE_ACCOUNT`,
`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`,
`VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`,
`VITE_FIREBASE_DATABASE_ID`

선택 환경변수 `NVIDIA_TEXT_MODEL` / `NVIDIA_VISION_MODEL`로 모델을 바꿀 수 있다 (비전 모델은 지정값을 먼저 시도하고, 단종 등으로 쓸 수 없으면 코드의 후보 목록으로 넘어간다) (기본값은 `.env.example` 참고).

> **`FIREBASE_SERVICE_ACCOUNT`를 빼먹지 말 것.** 없으면 레이트리밋이 인스턴스 메모리 폴백으로
> 동작해 방어력이 크게 떨어지고(서버리스라 인스턴스마다 카운터가 따로 논다), 회원 탈퇴가 503으로 실패하며, 크론(임박 재료 알림)도 Firestore를 읽지 못해 동작하지 않는다.

배포 전후 체크리스트는 [`docs/LAUNCH_PLAN.md`](docs/LAUNCH_PLAN.md) 4장을 따른다.
**약관·개인정보처리방침의 `[대괄호]` 플레이스홀더를 실제 운영자 정보로 채우고 법률 검토를 받은 뒤 오픈할 것.**

1. Firebase 콘솔 → Authentication → Settings → **승인된 도메인**에 배포 도메인 추가
2. Firebase 콘솔 → Firestore(해당 데이터베이스) → 규칙에 `firestore.rules` 내용 반영
3. 프로덕션 URL에서 로그인 → 재료 추가 → 영수증 스캔 → 추천 → **레시피 보기 → 이거 만들었어요** → 북마크 전체 플로우 확인
4. (알림 사용 시) 메뉴에서 **임박 재료 알림** 켜기 → `curl -H "Authorization: Bearer $CRON_SECRET" https://<도메인>/api/cron/expiry-notify`로 수동 테스트 → 앱 벨 아이콘에 알림 적재 확인

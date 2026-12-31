# 법무법인 피앤엘 회생·파산 사이트

메인 홈페이지(`/`)는 PC·모바일 반응형이고, 광고용 랜딩(`/hsps1`~`/hsps4`)은 PC에서도 모바일 폭(최대 480px)으로 보입니다.
Next.js 정적 내보내기라서 서버 없이 `out/` 폴더만 올리면 됩니다.

## 실행

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # out/ 생성
npm run preview  # 빌드 결과 확인
```

## 자주 바꾸는 곳

| 바꿀 것 | 위치 |
| --- | --- |
| 강조 컬러 | `app/globals.css`의 `--accent` (밝은 색이면 `--on-accent`, `--accent-strong`도) |
| 상황별 답변, 사례, 약력, 자주 묻는 질문 | `lib/content.ts` |
| 로고, 제목, 푸터 | `app/page.tsx` |
| 개인정보 처리방침·면책약관 | `lib/privacy.ts` (주소는 `/privacy`) |
| 폼 항목 | `components/InquiryForm.tsx`, 선택지는 `lib/content.ts` |

하단에 떠 있는 문의 카드는 숨겨 둔 상태입니다. `components/BottomCta.tsx`의 `SHOW`를 `true`로 바꾸면 다시 나타납니다.

## 메인 홈페이지와 성공사례

| 주소 | 내용 | 위치 |
| --- | --- | --- |
| `/` | 메인 홈페이지 | `components/home/HomePage.tsx`, `app/home.css` |
| `/cases` | 성공사례 전체 | `app/cases/page.tsx` |
| `/case/번호` | 사례 상세, 문의 폼 | `app/case/[id]/page.tsx` |
| `/admin` | 사례 등록·수정·삭제 | `components/admin/`, 연결 방법은 `admin-script/README.md` |

- 사례 원본은 `content/cases.json`, 사진은 `public/cases/`입니다. `/admin`에서 저장하면 이 파일이 바뀌고 자동으로 다시 배포됩니다.
- 관리자 화면은 토스 디자인 시스템의 모양에 피앤엘 초록을 씁니다. 색은 `app/admin.css` 맨 위의 `--main` 값에서 바꿉니다.
- 글이 없는 사례는 카드만 보이고 눌리지 않습니다. 글을 쓰면 "자세히 보기"가 나타납니다.
- 사례마다 보이는 곳(`show`: home 홈과 목록 / list 목록만 / none 숨김)을 관리자에서 정합니다. 홈에는 위에서부터 8개까지 나옵니다(`lib/cases.ts`의 `HOME_COUNT`).
- 상세 글 모양은 `components/home/CaseArticle.tsx`이고, 관리자 미리보기도 같은 것을 씁니다.
- 첫 화면 영상은 `public/home-city.mp4`, 첫 장면 사진은 `assets/home-hero-poster.jpg`입니다. 바꿀 때는 새 파일 이름으로 넣고 `components/home/HomePage.tsx`의 주소도 고치세요(H.264, 1920px, 5MB 안쪽 권장). 영상 위 어둡기는 `app/home.css`의 `.h-hero::before`입니다.
- 변호사 약력, 주소, 지도 핀 위치는 `lib/firm.ts`에 있습니다.
- 지도는 네이버 지도이고, 키는 `components/home/OfficeMap.tsx`에 있습니다. 네이버 클라우드 콘솔의 Web 서비스 URL에 등록한 주소에서만 나오며, 아니면 구글 지도가 대신 나옵니다.

## 스타일 비교

스타일마다 주소가 있습니다: `/hsps1` ~ `/hsps4`. PC의 비교 버튼은 `SHOW_COMPARE`로 켭니다. 문의를 제출하면 `/submit`으로 이동합니다.

- 스타일 1(기존 페이지): `components/OriginalPage.tsx`, `app/globals.css`
- 스타일 2(새로운 스타일): `components/modern/`, `app/modern.css`

## 문의 폼 연결

문의는 Google Apps Script 웹 앱을 거쳐 시트에 쌓입니다. 주소는 `components/useInquiry.ts`의 `ENDPOINT`이고, `NEXT_PUBLIC_INQUIRY_ENDPOINT`를 넣고 빌드하면 그 주소를 대신 씁니다.

시트에 저장된 것이 확인되면 `/submit`으로 이동합니다. 봇 확인은 Cloudflare Turnstile(Invisible)이고 코드는 `lib/turnstile.ts`입니다. 비밀 키는 앱스 스크립트의 스크립트 속성 `TURNSTILE_SECRET`에만 넣습니다.

보내는 값(JSON, `text/plain`):

```json
{ "name": "", "phone": "", "agree": true, "asset": "", "debt": "", "income": "", "ip": "", "page": "", "gclid": "", "style": "", "token": "", "botError": "" }
```

- `asset`, `debt`, `income`은 `lib/content.ts`의 선택지 문구 그대로이고, 고르지 않으면 빈 값입니다.
- `page`는 `utm_source`, 없으면 들어온 주소입니다.
- 응답을 읽을 수 없는 방식(no-cors)이라 스크립트 안에서 난 오류는 사이트에 보이지 않습니다. 스크립트를 고치면 시트에 실제로 들어오는지 꼭 확인하세요.

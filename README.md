# 법무법인 피앤엘 회생·파산 사이트

모바일 폭(최대 480px)으로 보이는 한 페이지 사이트입니다. PC에서도 같은 폭으로 가운데에 보입니다.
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

## 스타일 비교

스타일마다 주소가 있습니다: `/hsps1` ~ `/hsps4`. 홈(`/`)은 따로 만들기 전까지 스타일 1을 보여 줍니다(`lib/style.ts`의 `HOME_STYLE`). PC의 비교 버튼은 `SHOW_COMPARE`로 켭니다. 문의를 제출하면 `/submit`으로 이동합니다.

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

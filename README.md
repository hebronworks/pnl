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

## 문의 폼 연결

`.env.example`을 `.env.local`로 복사해 `NEXT_PUBLIC_INQUIRY_ENDPOINT`에 받을 주소를 넣고 다시 빌드합니다.
폼은 아래 JSON을 POST로 보내고, 2xx 응답일 때만 접수 완료를 보여 줍니다.

```json
{ "name": "", "phone": "", "asset": "", "debt": "", "income": "", "agree": true }
```

주소가 없으면 접수하지 않고 전화 안내를 보여 줍니다. 이 값은 브라우저에 공개되므로 비밀 키를 넣지 마세요.

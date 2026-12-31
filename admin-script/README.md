# 성공사례 관리자 연결하기 (처음 한 번)

법무법인은 홈페이지 주소 뒤에 `/admin`을 붙여 들어가 비밀번호만 넣으면 됩니다. 아래는 개발 담당자가 한 번만 하는 설정입니다.

1. **GitHub 토큰 만들기**: GitHub > Settings > Developer settings > Fine-grained tokens > Generate new token
   - Resource owner: `hebronworks`
   - Repository access: Only select repositories > `pnl`
   - Permissions > Repository permissions > **Contents: Read and write** (다른 권한은 주지 않습니다)
   - 만료일을 달력에 적어 두세요. 만료되면 저장이 안 되고, 새 토큰으로 바꾸면 다시 됩니다.
2. **스크립트 만들기**: https://script.google.com > 새 프로젝트 > `Code.gs` 내용을 통째로 붙여 넣기. 문의 접수 스크립트에 섞지 말고 새 프로젝트로 만드세요.
3. **비밀 값 넣기**: 프로젝트 설정 > 스크립트 속성에 `GITHUB_TOKEN`과 `ADMIN_PASSWORD`(12자 이상)를 추가합니다. 코드나 채팅에는 적지 마세요.
4. **확인**: 편집기에서 `연결확인` 함수를 실행하고 권한을 허용합니다. 로그에 "연결되었습니다"가 보이면 됩니다.
5. **배포**: 배포 > 새 배포 > 웹 앱. 실행 사용자는 "나", 액세스 권한은 "모든 사용자".
6. **주소 연결**: GitHub 저장소 > Settings > Secrets and variables > Actions > Variables에 `ADMIN_ENDPOINT`를 만들고 웹 앱 주소(`https://script.google.com/macros/s/.../exec`)를 넣은 뒤, Actions에서 배포를 다시 실행합니다.

`Code.gs`를 고쳤을 때는 "배포 관리 > 수정 > 새 버전"으로 올려야 주소가 바뀌지 않습니다.

## 알아 둘 점

- 저장하면 1~3분 뒤 홈페이지에 보입니다.
- 이 저장소는 공개 상태입니다. "숨김"으로 저장한 글과 삭제한 글·사진도 저장소 기록에서는 볼 수 있으니, 의뢰인을 알아볼 수 있는 정보는 처음부터 올리지 마세요.
- 비밀번호를 10번 틀리면 10분 동안 로그인이 막힙니다. 비밀번호는 스크립트 속성에서 바꿉니다.

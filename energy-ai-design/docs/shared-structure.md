# 구조물 공용 파일 생성

## 동작
웹의 `solar-five-models/index.html`에서 현재 계산 결과를 선택하고 공용 자료방의 기존 Supabase 계정으로 로그인한다. 저장 버튼은 `shared-structure` Edge Function에 모델과 매개변수만 전달한다. 서버가 같은 좌표를 사용해 DXF, SketchUp 2017 SKP, 3쪽 PDF, 공통 JSON을 생성한다. AutoCAD 및 SketchUp 본체나 Trimble SDK를 호출하지 않는다.

생성한 보고서는 기존 `reports`에 `source_app=energy-design`으로 기록한다. 첨부는 기존 `shared-reports` 비공개 버킷의 `사용자UUID/보고서UUID/` 아래에 기록하고 `report_files`에 등록한다. CAD/SKP는 기존 소비 앱과 호환되도록 `kind=attachment`로 등록한다. PDF와 JSON은 각각 기존 종류를 유지한다. 파일 및 메타데이터 저장 성공 후에만 UI가 완료를 표시한다. 생성 중 실패한 보고서는 첨부가 없거나 일부만 있을 수 있으며 완전한 세트로 표시해서는 안 된다.

## 공개 저장소
- DXF: https://github.com/dxfjs/writer, npm `@tarikjabiri/dxf@2.10.1` (MIT)
- SKP: https://github.com/hew3d/skpwright, commit `491e1fc7bb8ba135f7e3863d38abda29004c68bf` (GPL-3.0-only)
- WASM 어댑터의 대응 소스: `server/skp-writer`, 전체 라이선스 `server/skp-writer/LICENSE`.
- 잠금 파일: 루트 package-lock.json 및 server/skp-writer/Cargo.lock.

## 재현
Rust에 wasm32-unknown-unknown 타깃을 추가한 뒤:

```
cargo build --manifest-path server/skp-writer/Cargo.toml --release --target wasm32-unknown-unknown
cargo test --manifest-path server/skp-writer/Cargo.toml --release
```

WASM 바이너리를 base64로 변환하여 `server/shared-structure/skp-wasm.ts`의 wasmBase64 상수에 넣는다. 서버 모델 모듈은 web/solar-five-models의 동일 이름 파일과 동기화한다. 파일 6개를 shared-structure 함수로 배포한다. JWT 검증을 유지한다.

## 검증 범위
네 종류 파일 생성, SKP 독립 라이브러리 재읽기, 패널 면/부재 선분 생성 검증. 실제 SketchUp 및 AutoCAD 앱에서 열기, 실제 사용자 인증 후 Storage 저장 및 태행서 가져오기까지의 전 과정은 아직 미검증이다.

## 표현 범위
현재 기존 모델 계산 결과를 연결했다. 부재는 중심선이고 패널은 면이다. 실제 C형강 단면 솔리드·접합 상세·구조 안전 판정은 포함하지 않는다. PDF는 동일 좌표의 평면·정면·측면 및 수량 요약을 표시하며 기존 정식 보고서 양식을 대체하지 않는다. DWG는 생성하지 않으며 DXF를 사용한다. 공유 폴더 자체는 코드를 실행하지 않고 Edge Function이 실행을 담당한다.

# 2026-11-29 통합 배포 대조

| 요구 | 코드 및 확인 결과 | 상태 |
|---|---|---|
| 기존 지붕 보정 보존 | roof-correction, roof-symmetry 회귀검사 통과 | 포함 |
| 항공·지적선 → 하단 구조물 | pv-design solar-layout → structure-ui, design-state | 운영 브라우저에서 죽화로324-37 → 화곡리923-4, 건물4개 조회·선택·패널배치 확인 |
| PC 상세 화면 | desktop-studio: 설정/도면 2열, 지도·도면 확대 | 포함 |
| 5종 모델 | single, long2, long3, short2, short3: 30조건 통과; 메인 링크 및 /models/index.html 호환 경로 | 포함 |
| 물량·비용·접합판·볼트 | material-estimate: 밀도7850, 강재2000원/kg, 볼트1000원/세트; 기둥당 판2, 판당 볼트4 기본 가정 | 포함 |
| 부재·접합부 형상 | member-solids, solid-checks: 다각형 면 교차·포함 검사 | 포함; 정밀 CAD 검사와 구분 |
| CAD 정밀검사 | server/cad-kernel/kernel_check.py | 웹 서버 미연결; 제작공차·나사산 보증 미구현 |
| 시간별 음영 | solar-study, solar-position: 09~17시 패널 간 투영 비교 | 포함; 음영 손실 발전량 환산 미구현 |
| 혼합 구역 | mixed-design, mixed-checks: 통합 및 패널 교차·30도 투영 | 포함; 시간별 검토는 단일 구역 한정 |
| 기상·장애물 발전량 예측 | 기상자료·수목·주변 건물 미연동 | 미구현 |
| DXF·SKP 실제 재읽기 | file-preview + WASM; 실제 생성 SKP 2087선·234면 재읽기 | 포함; DXF 일부 도형 및 SKP 그룹 변환 미지원 |
| 파일 출력 | DXF/SKP/PDF/JSON/CSV/SVG 10파일 ZIP; 실제 PDF6쪽 파싱 | 확인 |
| 공용 자료방 | shared.mjs 로그인·저장·목록 | 코드 포함; 실제 로그인 저장 전 과정 미검증 |

검사: 기존 테스트7개, 5모델×3회전×2반전 30조건, 파일 생성·SKP 재읽기·PDF파싱 통과.

운영 검증: 5모델 선택 모두 정상, 평면 전환, 실주소 건물선에서 하단 구조물 생성·물량계산, 입체 보기, 09~17시 음영 표 확인. 음영 간격 해제 시 잘못된 “적용” 문구를 수정.

후속 변경: 정밀 CAD 서버는 이후 연결되었으며 현재 기능·제한·운영검증은 CAD_KERNEL.md를 따른다. 이 문서의 미연결 상태는 통합본 최초 배포 시점 기록이다.

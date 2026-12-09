# viet — 가상 피팅 레이어 파이프라인 (맥미니 작업 환경)

> **방향 변경 (2026-12-09): 한국 랭킹(에이블리·무신사)으로 뜨는 스타일 선정 → 1688에서 같은·비슷한 옷 공급 → 주문·발송.**
> 원산지(한국산)는 차별점 아님, "한국 트렌드 선별"이 가치. 상세: docs/BUSINESS-PLAN.md 0절. 다음 시험 = 랭킹 상위 20개의 1688 매칭률·가격차.
>
> **최신 기획안 (2026-12-06): [docs/BUSINESS-PLAN.md](docs/BUSINESS-PLAN.md) — 이것부터 읽을 것.** 고객은 한국 옷을 이미 파는 베트남 셀러만,
> 가치는 "한국에서 뜨는 옷" + 코디 보드 + AI 판매 사진(실물 사진 병기) + 사입·배송 대행. 배송 기간·결제 방식·수수료는 대표가 정할 값(지어내지 말 것).
>
> **사업 모델 (2026-10-20 결정, 회사 PC): A안 = 동대문 도매 → 베트남 판매자 소싱 대행.**
> 베트남 판매자가 앱에서 고름 → 우리가 도매가로 사입·검수·묶음 → 관세 포함 베트남 배송. 수익 = 대행 수수료 + 물류 차익.
> 이전 원칙 "운영자는 구매대행·결제·배송 안 함"은 폐기. 소매몰(클래식블랑 등) 크롤링은 마진·사진 권리 문제로 **실서비스 데이터 출처가 아님**(시험용).
> 도매 노출 수수료(B)·정보 구독(C)은 나중 확장. 시장조사: [docs/MARKET-RESEARCH.md](docs/MARKET-RESEARCH.md) — 링크샵스(동대문 B2B, 2024 폐업) 실패 원인 필독.
>
> **현재 방향 (2026-10-19 결정): 코디 보드.** 마네킹·모델에 옷을 입히는 방식(로컬 AI, GPT, AI 없는 종이 인형)은 모두
> 실사용 품질에 못 미쳐 보류. 크롤링한 "옷만 찍힌 상품컷"을 그대로 카드로 놓고 아우터 | 상의 / 하의(또는 원피스)를 조합한다.
> 아래 "코디 보드" 절부터 읽을 것. 그 아래 내용은 지금까지의 시험 기록.

## 작업 방식
- 답변과 설명은 한국어로, 짧고 직접적으로. 결정된 사항은 옵션을 다시 나열하지 말고 바로 실행할 것.
- 이상적인 결과보다 실제로 깨질 수 있는 지점(메모리, 디바이스, 품질)을 먼저 짚을 것.
- 사용자는 개발자가 아님. 터미널 명령은 복사해서 바로 실행 가능한 형태로 제시할 것.
- 오래 걸리는 실행(이미지 생성)은 돌리기 전에 예상 소요 시간을 알릴 것.

## 환경
- 머신: Mac mini M4, RAM 16GB, macOS 26.6.2 (2026-10-06 확인)
- 디스크 여유 4.9GB (2026-10-07, 98% 사용). 메모리 부족 시 스왑할 공간이 적어 위험 → 큰 모델 다운로드 금지, 사용자에게 정리 권유
- **2026-10-09 로컬 피팅 환경 삭제** (사용자 요청: M4 로컬 생성은 한계 확인). 휴지통 ~/.Trash/viet-local-fitting-2026-10-09 로 이동(4.3GB):
  factory/.venv, factory/weights(FASHN 모델·DWPose), factory/hf-cache(인체 분할 모델), factory/vendor, uv Python 3.11, 이 프로젝트가 만든 uv 캐시.
  남긴 것: node·uv(brew, 프로젝트 전부터 있었음), out/(결과), in-sample/(모델·상품 사진), 프로젝트와 무관한 기존 설치물(Ollama 등, 사용자가 유지 선택).
  → 지금 이 맥에서는 make_layers.py·pose_check.py·reextract.py가 안 돈다. gpt_tryon.py(표준 라이브러리만 사용)는 시스템 python3로 실행 가능.
  → 다시 쓰려면: 휴지통을 비우기 전이면 되돌려 놓기, 비웠으면 `bash factory/setup_mac.sh` (약 10분, FASHN 모델 포함 약 4GB 다운로드).
- 저장소: https://github.com/kjd1374/viet (브랜치 main)
- 로컬 경로: ~/viet (Claude Code 신뢰 폴더)
- 파이프라인 폴더: ~/viet/factory — 모든 실행은 여기서
- 파이썬: ~/viet/factory/.venv/bin/python (venv는 factory 안에 있음. ~/viet 루트에는 없음)
- 맥미니 안내 문서: ~/viet/docs/MAC-MINI-GUIDE.md
- 이 프로젝트는 원래 다른 PC에서 Claude Code로 개발했음. 그쪽 맥락은 없으니, 필요하면 git log와 코드를 직접 읽고 파악할 것.

## 구성 요소
- 진입점: factory/make_layers.py
- 착용 모델: factory/vendor/fashn-vton-1.5 (FASHN VTON 1.5, MMDiT 계열)
  - 가중치: factory/weights/model.safetensors
- 포즈 인식: DWPose — factory/weights/dwpose
- 인체 파싱: FashnHumanParser — Hugging Face fashn-ai/fashn-human-parser (실행 시 원격 확인 요청 발생)
- 표준 모델 사진(사용자가 AI로 생성, 1024x1536): in-sample/m01.png 슬림·base / m02.png m01과 같은 체형+안경 / m03.png 곡선 체형
  (2026-10-07 받은 파일은 m02·m03이 뒤바뀌어 있어 이름을 맞바꿈). in-sample/models.json: m01·m02 그룹 S(m01 base), m03 그룹 M base
- 데모 입력: in-sample/person0~6.png(FASHN 데모), items.json
- 포즈 검사: factory/pose_check.py (DWPose 키포인트). 촬영 가이드: docs/MODEL-PHOTO-GUIDE.md
- 출력: factory/out/<폴더>/ (레이어, preview_composite.png, catalog.json)

## 실행 명령 (MPS)
```
cd ~/viet/factory
PYTORCH_MPS_HIGH_WATERMARK_RATIO=0.7 PYTORCH_MPS_LOW_WATERMARK_RATIO=0.5 \
.venv/bin/python make_layers.py --model in-sample/m01.png --items in-sample/items.json \
--out out/<새폴더> --steps 20 --limit 1
```
- 두 환경변수는 필수. 없으면 맥이 메모리 부족으로 먹통이 된 후 재부팅됨(실제 발생).
- HIGH만 1.4 미만으로 주면 "invalid low watermark ratio" 에러로 CPU 폴백됨 → 반드시 LOW를 HIGH보다 작게.
- 이제 make_layers.py가 두 값을 자동 설정함(HIGH 0.7, LOW 0.5). 위처럼 직접 줘도 됨.
- 정밀도: --dtype auto|fp32|bf16|fp16 (맥 기본 bf16). 폴백 시 traceback 전체가 로그에 남음.
- 출력 폴더는 매번 새 이름으로(mac-test ~ mac-test5, mac-test3b, std-m01, std-m01-fp32, final-test 사용됨).
  이미 있는 폴더면 만든 상품은 건너뜀(시작 시 안내 출력). 다시 만들려면 --force
- 생성 전에 모델 사진 포즈 검사. 불합격이면 종료(코드 2). 셀카(person5) 등으로 시험하려면 --skip-pose-check

## 이미 적용한 수정 (유지할 것)
- factory/vendor/fashn-vton-1.5/src/fashn_vton/tryon_mmdit.py 35번째 줄 (RoPE):
  `dtype=torch.float64` → `dtype=(torch.float32 if pos.device.type == "mps" else torch.float64)`
  이유: MPS는 float64 미지원. 이 수정 전에는 생성 첫 스텝에서 CPU로 폴백됐음.
- vendor는 .gitignore 대상(서브모듈 아님) → 수정은 factory/patches/fashn-vton-mps.patch로 커밋,
  setup_mac.sh가 클론 직후 자동 적용함. vendor를 고치면 이 patch 파일도 다시 만들 것:
  `git -C factory/vendor/fashn-vton-1.5 diff > factory/patches/fashn-vton-mps.patch`

## 지금까지 테스트 결과
| 폴더 | 디바이스 / 정밀도 | 스텝당 | 착용 전체 | 품질 |
|---|---|---|---|---|
| out/mac-test | CPU / float32 | 24.3s | 491s | 옷 교체 깔끔. 단, 오른쪽 어깨·소매 끝에 원래 옷(핑크) 테두리가 남음 |
| out/mac-test2 | CPU / float32 (MPS 실패 폴백) | 22.2s | 450s | mac-test와 동일 수준 |
| out/mac-test3 | MPS / bfloat16 | 8.9s | 190s | 합성 결과는 엉망. 단, AI 생성 원본(raw/s01.png)은 CPU만큼 깨끗함 → 정밀도 문제 아님 |
| out/mac-test4 | MPS / bfloat16, 정면 사진 person2 | 9.7s | 199s | 깔끔. 핑크 띠 같은 문제 없음. 소매 끝·밑단에 원래 옷(파랑) 얇은 테두리만 남음 |
| out/mac-test5 | mac-test4 다시 잘라내기(--orig-dilate 6) | - | - | 파란 테두리 사라짐. 사용자 OK 기준 충족 |
| out/mac-test3b | mac-test3 다시 잘라내기(--orig-dilate 6) | - | - | 허리 핑크 띠 사라짐. 그 자리는 AI가 그린 반바지 허리로 채워짐(다른 옷 덮음 0.6%) |
| out/std-m01 | MPS / bfloat16, m01(표준 A포즈) | 9.8s | 197s | raw 깨끗. 합성본만 어깨 살색 번짐 + 소매 밑 팔에 검은 얼룩 (원인·수정은 아래 "합성 경계 수정") |
| out/std-m01-fp32 | MPS / float32, m01 | 13.4s | 268s | std-m01과 동일 → 정밀도 무관 확정. 맥 기본은 bf16 유지 |
| out/final-test | MPS / bfloat16, m01, 경계 수정 후 | 11.3s | 226s | 합성본 깨끗(어깨 번짐·팔 얼룩 없음, raw와 거의 같음). 종료 abort 없음. **판단: 이 방식 유지 → 다음은 체형 그룹 재사용** |

- 세 테스트 모두 상의 1개, 덮는 면적 5%, 보호 영역 3%(face, hair, jewelry, bag, glasses, hat).
- 테스트 모델 사진은 거울 셀카(폰을 든 손이 상체를 가림) — 최악 조건임.
- mac-test4부터는 FASHN 데모 person2(정면 전신, 손이 상체 안 가림, 티+면바지). person0~6은 in-sample에 받아 둠(get_samples.py와 같은 출처).

## mac-test3 분석 결과 (2026-10-06)
- 원인은 bf16이 아니라 레이어 합성 방식. AI가 새 티를 원래 핑크 티보다 짧게 만들었고(반바지 허리도 올림),
  레이어에는 새 옷만 들어가므로 그 아래 원래 핑크 옷이 그대로 비침 → 허리 핑크 띠.
- 즉 "새 옷이 원래 옷보다 작으면 원래 옷이 보인다"는 구조적 문제. 마스크 몇 px 확장(4-2)으로는 이 띠를 못 덮음.
- 대책: 모델 사진 표준에서 "몸에 붙는 얇은 기본 옷"을 입히는 것 + 원래 옷 영역을 레이어에 포함하는 보정.
- 비교 이미지: factory/out/compare/mac-test3-분석.jpg

## 원래 옷 테두리 제거 (4-2, 완료 2026-10-06)
- extract.py: base에서 원래 입던 같은 종류 옷 영역을 --orig-dilate px(기본 6) 넓혀, 새 옷이 안 덮는 부분은
  AI 착용 결과(피부·배경)로 채움. 가장자리 색 정리는 새 옷의 바깥 테두리에만 적용(안 그러면 검은 선 생김).
- make_layers.py / reextract.py 둘 다 --orig-dilate 옵션. 테두리 남으면 키우고, 배경이 번져 보이면 줄임.
- "다른 옷 덮음 %" 로그: 새 옷이 원래 옷보다 작아 그 자리에 하의 등이 레이어에 들어간 비율. 0.5% 넘으면 경고.
  이 경우 다른 하의와 조합하면 어색할 수 있음 → 모델은 몸에 붙는 얇은 기본 옷을 입고 촬영해야 근본 해결.

## 합성 경계 수정 (2026-10-07, std-m01 문제)
- 진단: 분할 마스크는 정확(실제 옷 경계와 1~2px). raw는 깨끗하고 합성 단계만 문제.
  1) 어깨 살색 번짐: base는 민소매라 맨어깨가 새 티 가장자리 밖으로 1~2px 튀어나옴 + 안쪽 feather로 그 살이 비침.
  2) 소매 밑 팔의 검은 얼룩: "검은 반투명 그림자"(shadow_ring)가 소매 주변 피부를 넓게 어둡게 함.
- 수정(extract.py): 새 옷 둘레 --orig-dilate px 안의 base 피부도 AI 결과로 채움(base_skin) → 번짐 제거, 실제 그림자는 이 띠에 담김.
  shadow_ring 기본 0(끔), feather 1.6→1.0(경계 선명). 기존 원래 옷 가리기(4-2)는 그대로.
- 출력 추가: out/<폴더>/raw.png(첫 상품 생성 원본), compare.png [원본 모델 | raw | 합성본], compare/<상품>.png,
- 2배 업스케일은 생략: 원본 고해상도 사진 위에 레이어만 키워 얹는 방식(1초)은 어깨에 원본 살이 튀어나오고
  소매 밑 피부 띠에 화질 차이가 보여 합성본보다 나빴음. 제대로 하려면 Real-ESRGAN 등 AI 업스케일러가 필요한데
  모델·패키지 추가 다운로드가 필요하고 디스크 여유가 4.9GB라 보류. 디스크 정리 후 재검토.
- 종료 시 "libc++abi recursive_mutex lock failed" abort: 결과 저장 후 os._exit로 파이썬 정리 단계를 건너뛰어 해결.

## 표준 모델 사진 검사 (4-3, 완료 2026-10-06)
- pose_check.py: 불합격(생성 건너뜀) = 전신 아님, 앉음, 정면 아님(좌우 반전·어깨 기울기>10°·어깨너비/몸통<0.55·코 치우침), 두 눈 안 보임,
  손목·팔꿈치·아래팔이 몸통 사각형(양 어깨·양 골반, 90% 축소) 안. 주의 = 팔 벌림<8°, 키 비율 70~95% 밖, 가운데 아님, 배경 편차>18.
- 기준값은 데모 7장으로 맞춤: person2·6 주의, 나머지(셀카·앉은 사진) 불합격. 표준 사진이 모이면 재조정.
- 결과는 out/pose-check/<이름>.jpg(관절 그림) + .json(키포인트). 4-4에서 키포인트 json 재사용 예정.
- 가이드 핵심: 모델은 몸에 붙는 연회색 민소매+바이커 쇼츠(원래 옷 비침 방지), 머리 묶기, 액세서리 없음, 삼각대·배꼽 높이·3m·바닥 테이프.
- 아직 표준 포즈 실제 사진 없음 → 사용자가 가이드대로 촬영 후 m01.png 등으로 넣어야 4-4 시험 가능.

## GPT(Codex) 생성 시험 (2026-10-07) — 로컬 FASHN 1.5 대체 후보
- 사용자 판단: 로컬 결과(576x864, 4분/벌)는 실사용 수준이 아님 → 외부 생성 검토.
- 맥에 Codex 앱 설치·ChatGPT 구독 로그인 상태. 앱 내장 CLI: /Applications/Codex.app/Contents/Resources/codex (0.137 alpha)
  - 기본 모델(gpt-6-astra)은 이 CLI 버전에서 거부됨 → `-m gpt-5.5` 지정. Codex 앱 업데이트 권장.
  - `-i` 는 여러 파일을 받으므로 프롬프트는 stdin(heredoc)으로 넘길 것. 이미지 생성은 구독 사용량을 텍스트보다 3~5배 빨리 씀.
- 명령 예 (out/gpt-test):
  `codex exec -m gpt-5.5 --skip-git-repo-check -s workspace-write -C <출력폴더> -i m01.png -i garment.jpg <<'EOF' ... EOF`
  프롬프트: 첫 이미지의 탱크톱만 두 번째 이미지 옷으로 교체, 나머지(얼굴·체형·포즈·배경·구도) 동일, 1024x1536, gpt_tryon.png로 저장.
- 결과: 약 1분, 1024x1536. 옷 주름·로고 선명, 로컬보다 확연히 좋음. 로고 아이콘 세부는 약간 다시 그려짐.
  포즈 이동: 코·손목 0.5px, 어깨 3px, 골반 5~7px, 발목 2px(1536 높이 기준). 배경 거의 동일, 얼굴은 약간 달라짐(색차 6).
- GPT 결과로 기존 잘라내기(extract.py, orig_dilate 10, feather 1.6, 원본 해상도) → 합성본 깨끗, 얼굴은 원본 m01 그대로 유지.
  비교: factory/out/compare/gpt-vs-local.jpg, gpt-레이어합성.jpg
- `--engine gpt` 구현 (factory/gpt_tryon.py). 실행:
  `cd ~/viet/factory && .venv/bin/python make_layers.py --engine gpt --model in-sample/m01.png --items in-sample/items.json --out out/<새폴더>`
  - 기본 엔진은 여전히 fashn(로컬). gpt는 FASHN 모델을 안 올리고 분할 모델만 CPU로. 기준 이미지 최대 1536px, 가장자리 폭은 해상도에 비례.
  - 한 상품 실패해도 다음으로 진행, 사용량 한도면 중단(다시 실행하면 만든 것은 건너뜀). 구독 사용량은 ~/.codex/sessions 기록에서 읽어 로그에 표시.
  - 결과 폴더에 overview.jpg(상품별 단독 합성본 한눈에 보기) 추가.
- out/gpt-all (m01, 8개 전부): 개당 48~84초, 총 약 10분, 구독 사용량(7일 기준) 19%→20% (8장 ≈ 1%).
  단독 합성본은 8개 모두 깨끗(무늬·프린트·시퀸·트임 재현 좋음). 비교: out/compare/gpt-all-1.jpg, gpt-all-2.jpg
- **조합 문제(out/compare/gpt-조합.jpg)**: 크롭 상의(s02, s04) + 하의 조합에서 허리에 회색 띠, s01+s05도 허리에 회색 조각.
  원인: base(m01)가 허리를 덮는 긴 탱크톱. ① 크롭 상의는 탱크톱 자리를 AI가 그린 맨배+회색 반바지 허리로 채워 레이어에 담고(다른 옷 덮음 1.3~1.4%),
  ② 하의는 탱크톱에 가려진 허리 부분이 레이어에 없음 → 조합하면 그 사이로 회색이 보임.
  대책 후보: base 모델을 배꼽 위 스포츠브라 + 짧은 쇼츠로 바꿈(GPT로 m01을 수정해 만들 수 있음) → 상의·하의 사이가 base의 맨살.
  그래도 남으면 레이어를 "옷"과 "밑깔림(가린 자리 채움)" 두 장으로 나눠 앱에서 밑깔림을 먼저 그리게(src/components/Styling.tsx) 변경.
  대량 생산은 구독 한도 대신 OpenAI API(gpt-image-1-mini 중간 화질 1024x1536 약 $0.015/장) 또는 FASHN API($0.075) 검토.

## 마네킹 + 상품 사진 얹기 방식 (2026-10-19 시험 중) — AI 생성 없음
- 사용자 방향: AI가 입힌 듯한 사실감은 지금 목표 아님. 기본 마네킹 위에서 실제 상품을 마음대로 조합해 보는 게 핵심.
  크롤링 데이터는 대부분 옷만 찍힌 사진 → 배경(·치수 표시)만 지우면 레이어가 된다는 판단.
- factory/flat_layers.py (시스템 python3, Pillow·numpy만): 배경 제거(테두리에서 이어진 배경색 + 바닥 그림자, 떨어진 글자 조각 버림,
  가장자리 2px 안쪽으로 줄이고 안쪽 색으로 채움) → 마네킹 실루엣에서 기준선 자동 측정(anchors.json, 손으로 고쳐 --anchors 가능)
  → 카테고리별 규칙(상의: 몸통 폭→가슴 폭×1.15, 옷깃→목 아래 / 하의: 허리밴드 폭→밴드 폭×1.12 / 원피스: 가장 좁은 줄→허리)으로 배치.
  상품별 미세 조정 items.json "fit": {dx, dy, scale}. 결과는 make_layers와 같은 형식 + fitting.html(더블클릭으로 조합 시험).
  `cd ~/viet/factory && python3 flat_layers.py --mannequin in-sample/flat/mannequin.png --items in-sample/flat/items_partial.json --out out/<새폴더> --combos s01+s05`
- 마네킹: in-sample/flat/mannequin.png (GPT로 생성한 얼굴 없는 회색 마네킹, 1024x1536).
- 시험 입력: 옷만 찍힌 원본 3장(garment7 티, garment3 블라우스, garment5 스커트) + GPT로 만든 펼친 사진 2장(flat_s03, flat_s04).
  사용자 지적: GPT로 만든 시험 사진은 실제 크롤링 사진과 달라 의미가 적음 → 나머지 생성 중단. **다음은 실제 크롤링 상품 사진으로 시험**.
- 결과(out/flat-try/combos.jpg): 배치는 종이 인형 수준으로 동작. 확인된 문제:
  ① 흰 옷 + 흰 배경(스커트): 색만으로는 경계가 안 나뉘어 가장자리가 뜯김 ② 옷 안쪽 구멍(홀터넥 목 부분)의 흰 배경이 남음
  ③ 펼친 소매는 마네킹 팔 각도와 안 맞음(사용자 기준상 허용). ①은 배경 제거 모델(rembg 등, 생성 AI 아님)이 필요할 수 있음.
- Codex: 2026-10-09 brew로 CLI 0.162 설치됨(/opt/homebrew/bin/codex). ChatGPT 계정에서 `-m gpt-5.5` 거부 → gpt_tryon.py는 기본 모델 사용,
  추론 강도 low. 2026-10-19 구독 사용량(7일) 58%.

## 실제 쇼핑몰 크롤링 시험 (2026-10-19, classic-blanc.com, 카페24)
- factory/crawl_cafe24.py: 카테고리별 무작위 상품 → 상세 이미지 중 "상품컷"(흰 배경·옷 하나·여백·피부 적음)을 자동 선택.
  대표 이미지는 모델컷이라 안 씀. 세트 상품 건너뜀. robots.txt상 상품 목록·상세는 허용, 요청 간 0.4초 쉼.
  `cd ~/viet/factory && python3 crawl_cafe24.py --site https://classic-blanc.com --cat top=25 --cat bottom=58 --cat dress=26 --cat outer=57 --per 5 --out in-sample/real --source-name 클래식블랑`
  결과 in-sample/real/ (저장소에 안 올림). 카테고리: 상의 25, 하의 58, 원피스세트 26, 아우터 57.
- 수집: 세트 아닌 상품 28개 중 20개(71%)에서 상품컷 발견. 원피스 카테고리는 22개 중 13개가 세트라 건너뜀.
- **실제 상품컷의 대부분(상의·원피스·아우터)은 크림색 상반신 마네킹(토르소)에 입혀 찍은 것**, 하의·일부만 바닥에 펼친 사진.
  → 배경만 지우면 토르소 목·골반이 남음. flat_layers.py에 토르소 제거 추가(옷 윗가운데에서 따뜻한 크림색 측정 → 그 색에 가깝고 배경에 닿은 영역 제거).
- 결과(out/real-test2/cutouts.jpg, combos.jpg): 어두운 옷 + 펼친 하의는 종이 인형 수준으로 쓸 만함.
  실패: ① 흰색·크림색 옷이 토르소와 색이 같아 같이 지워짐(t6617 흰 티 너덜너덜, t6679 세트의 크림 티 사라짐, d4555 흰 니트 토르소 못 찾음)
  ② 토르소 조각이 어깨에 조금 남음(t6575, d6502) ③ 긴소매는 아래로 곧게 내려와 마네킹 팔과 각도가 안 맞음 ④ 펼친 니트는 작고 높게 붙음.
- 판단: 생성 AI는 필요 없지만, 토르소 컷을 안정적으로 처리하려면 옷 영역 분할 모델(예전 FashnHumanParser 같은 종류, CPU 1초 내외)이 필요할 가능성 큼.

## 코디 보드 (2026-10-19, 현재 방향)
- 사용자 판단: 종이 인형 방식(out/real-test3)은 "도저히 못 써먹겠다". 매번 AI 생성은 원치 않음. GPT 착용 품질도 기대 이하로 기억.
  → 몸에 입히지 않는 코디 보드로 결정. 아우터를 상의 위에 겹친 모습은 못 보는 대신 옆 칸에 나란히 보여 줌.
- 앱(src/components/Styling.tsx): 보드 = 아우터(왼쪽, 두 줄) | 상의(오른쪽 위) / 하의(오른쪽 아래). 원피스면 오른쪽 두 줄 한 칸.
  아우터를 안 고르면 한 줄(가운데)로 줄이고 아래에 "+ 아우터". 빈 칸을 누르면 그 탭으로, 옷 카드를 누르면 구매 정보.
  자리(slot)마다 key가 고정이라 상의만 바꾸면 하의 카드 DOM은 그대로. 고르기 줄의 썸네일도 상품컷(object-fit: contain, 흰 배경).
- 데이터: Product에 boardImageUrl(상품컷, 없으면 imageUrl), currency(USD|KRW|VND, KRW는 "24,000원"), layerUrl은 선택.
- 구매 정보(Sheet.tsx, 2026-10-19 사용자 요청): "원 판매처 링크/열기" 줄 삭제. 대신 "착용 사진 · 참고용"
  가로로 넘기는 사진 줄(modelImageUrls) = 판매처 상세 페이지의 모델 착용컷. sourceUrl 데이터는 남겨 둠(화면에만 안 보임).
  크롤러가 상품마다 착용컷 최대 5장을 골고루 고름(is_model_shot: 세로형·피부 4%↑·색 편차 큼·흰 단색 배경 아님).
  이미 받은 상품은 `python3 crawl_cafe24.py --site https://classic-blanc.com --out in-sample/real --update-photos`(약 8분).
  catalog.json의 model은 이제 선택(없어도 됨).
- 크롤링 → 앱 반영:
  `cd ~/viet/factory && python3 crawl_cafe24.py --site https://classic-blanc.com --cat top=25 --cat bottom=58 --cat dress=26 --cat outer=57 --per 5 --out in-sample/real --source-name 클래식블랑`
  `python3 publish_board.py --items in-sample/real/items.json` → public/catalog (탐색 카드 = 대표 모델컷, 보드 = 상품컷. 저장소에 안 올림)
  `cd ~/viet && npm run dev` (node_modules 설치됨, 약 110MB)
- 테스트: `npx tsc -p .`, `npx vitest run`(26개 통과), `npx playwright test`(30개 통과).
  playwright.config.ts: 맥은 설치된 Google Chrome(channel chrome), Windows는 Edge. PW_CHANNEL로 바꿀 수 있음.
  e2e는 docs/screenshots를 다시 그린다 → 바꾼 화면(40~44 styling)만 커밋하고 나머지는 git checkout으로 되돌릴 것.
- e2e 전체 30개 통과(2026-10-19, 3회 연속). 예전 실패 2개 + 가끔 실패 1개의 원인은 저장 경합:
  화면은 저장보다 먼저 바뀌고(낙관적 갱신) 테스트가 그 즉시 새로고침 → 진행 중인 IndexedDB 기록이 페이지와 함께 취소됨
  (맥 Chrome은 새로고침이 빨라 드러남). 안내 숨기기·코디 설정 저장(saveMeta)은 기다릴 방법조차 없었음.
  수정: appStore.saveMeta를 결정 저장과 같은 직렬 체인(writeChain)에 넣어 flush()가 설정까지 기다리게 함,
  e2e helpers의 waitForSave(page)로 "유지되는지" 보는 새로고침 앞에서 기다림. 오프라인 "새로고침 직전 동작" 시험은 일부러 안 기다림.

## 트렌드 첫 화면 + 세트 할인 (2026-12-09, 노트북)
- 흐름: `#/trends`(트렌드 카드) → `#/trend/<id>`(카테고리 탭 + 상품 그리드, 북마크로 담기) → "세트 맞추기" → 코디 보드(이 트렌드에서 담은 옷으로 자동 배치)
  → 2벌 이상이면 세트 할인가 표시 → "세트 구매 요청" = 요청 글 복사(Zalo에 붙여 넣기용, 복사 막히면 글 상자 표시).
- 데이터: factory/trends.json(트렌드별 상품 id, setDiscountPercent, note) → publish_board.py가 catalog.json에 넣음(`--trends`, 없는 id는 뺌).
  지금 trends.json은 **예시**(클래식블랑 상품, 할인 5%는 임시값). 대표가 정할 값: 세트 할인율·수수료율.
- 트렌드가 있으면 `/`로 들어올 때 `#/trends`로 시작. 더미 카탈로그(e2e)는 트렌드가 없어 예전처럼 탐색부터 → 기존 테스트 영향 없음.
- 크롤러: 2026-12 상세 이미지가 cafe24img.poxo.com 절대 주소로 바뀜 → crawl_cafe24.py detail_images()가 둘 다 처리.
- 이 노트북(Windows) e2e: 첫 테스트 1~2개가 vite 첫 로딩이 느려 시간 초과로 가끔 실패(변경 전 코드에서도 같음). 나머지 통과.

## 공유 · 노트북 (2026-12-06)
- `npm run share` (scripts/share.sh): `npm run build` → `vite preview` 4173 → cloudflared 무료 Quick Tunnel(*.trycloudflare.com) → 공유 주소 출력.
  완성본만 공개(개발 서버 아님), caffeinate로 잠자기 방지, 주소 만들기 실패 시 3번 재시도. Ctrl+C로 종료. 주소는 매번 바뀜.
  vite.config.ts preview.allowedHosts에 '.trycloudflare.com' 허용(Vite 8은 모르는 호스트를 막음).
- 첫 시도는 "failed to parse quick Tunnel ID: invalid UUID length: 0"으로 실패, 재실행에 성공 → 재시도 넣음.
  cloudflared 2026.5.0 설치됨(최신 2026.12.0). 계속 실패하면 `brew upgrade cloudflared` 검토.
- 노트북 안내: docs/SHARE.md (보기만 = 공유 주소, 직접 실행 = clone → npm install → 상품 다시 크롤링 → publish_board → npm run dev).
  public/catalog·in-sample은 저작권 때문에 GitHub에 안 올림.

## 실측 사이즈 기준 배치 (2026-10-19) — 사용자 요청: "사이즈 영역을 정하고 옷을 그 사이즈에 맞춰라"
- 카페24 상세 페이지의 "사이즈 정보"(에디봇) 표가 HTML 글자로 있음 → crawl_cafe24.py가 파싱(총길이·어깨·가슴·소매·허리·엉덩이·허벅지·밑위·밑단, cm 단면).
  사이즈가 여러 개면 FREE→M→S 순으로 하나 고름. 이미 받은 상품은 `--update-sizes`로 표만 다시 읽음. 20개 모두 실측 있음.
- flat_layers.py 기본이 `--fit-by measure`: 마네킹 키 `--height-cm 170` → 1cm=8.41px (몸 정면 폭 가슴 26·허리 21·골반 33cm).
  크기 = 실측 총길이(cm)÷사진 속 옷 높이. 세로 위치: 상의·원피스·아우터는 옷 맨 위를 목 아래(collar_y)에,
  하의는 가랑이 높이 − 밑위×0.9 (밑위 없으면 band_y). 실측 없으면 상품명 낱말별 기본 총길이(DEFAULT_LENGTH).
  바닥에 펼친 사진(토르소 아님)은 가로만 0.78배(FLAT_WRAP: 펼친 폭≈둘레의 절반 → 입었을 때 정면 폭).
- 결과(out/real-test3/combos.jpg): 바지가 발목까지, 반바지는 허벅지 중간, 미니 원피스 길이 등 크기·위치가 일관되게 맞음.
  남은 문제: 토르소 조각이 어깨에 남는 것(t6575, d6398), 흰 옷 깨짐, 상품컷 속 집게·택(b6340, b6045),
  토르소에 입힌 긴소매가 몸통 옆으로 곧게 내려와 마네킹 팔과 따로 놂.

## 최종 품질 테스트 (2026-10-07) — 다음 단계 결정
- 재실행 명령: `cd ~/viet/factory && .venv/bin/python make_layers.py --model in-sample/m01.png --items in-sample/items.json --out out/final-test2 --steps 20 --limit 1`
- 결과: out/final-test/compare.png. 합성본이 raw와 거의 같은 수준으로 깨끗 → 레이어 방식 유지.
- 다음: 2순위 과제(체형 그룹 재사용: --models, transfer_layers.py). m01(base)·m02(같은 그룹 S)·m03(그룹 M base) 준비됨.
- 종료 시 "resource_tracker: leaked semaphore" 경고 1줄은 os._exit 때문에 나오는 무해한 메시지.

## 1순위 과제: mac-test3 품질 원인 파악 (위 분석으로 정밀도 원인은 배제됨, 완료)
- CPU float32는 깔끔했고 MPS bfloat16은 망가짐 → 먼저 정밀도를 의심.
- MPS에서 float32 강제로 한 번 돌려 비교할 것 (메모리 압력 확인하면서). 깨끗하면 bfloat16이 원인.
- float32로 메모리가 부족하면 float16 시도. bfloat16은 MPS에서 연산 정확도 문제가 있을 수 있음.
- 그래도 깨지면 float32 수정 외 MPS 연산 차이(attention, 보간 등) 확인.
- 결과 판단은 수치 로그만 보지 말고 preview_composite.png를 사용자에게 확인받을 것.

## 2순위 과제: 체형 그룹 기반 레이어 재사용 구조
### 배경
현재는 모델 × 상품마다 AI 착용 생성(MPS 약 3분, CPU 약 8분). 레이어는 그 모델의 체형·포즈에 맞춰진 것이라 다른 모델에 그대로 못 씀.
→ 체형 그룹별 대표 모델에만 생성하고, 같은 그룹의 다른 모델에는 레이어를 변형해서 재사용.

### 1. 모델 사진 표준 (입력 검증)
- 정면 전신, A포즈(팔을 몸통에서 살짝 뗌), 손이 상체를 가리지 않을 것
- 단색 배경, 같은 촬영 거리·높이
- DWPose 키포인트로 자동 검사: 손목·팔꿈치가 몸통 영역과 겹치면 경고 후 건너뜀

### 2. 모델 목록: in-sample/models.json
```
[
  {"id": "m01", "image": "in-sample/m01.png", "group": "M", "base": true},
  {"id": "m02", "image": "in-sample/m02.png", "group": "M", "base": false}
]
```
- group마다 base: true인 대표 모델은 정확히 1명

### 3. make_layers.py 변경
- --models in-sample/models.json 옵션 추가 (기존 --model 유지)
- AI 생성은 base 모델에만
- 레이어 저장 시 base 모델의 DWPose 키포인트도 json으로 저장

### 4. 새 스크립트: transfer_layers.py
- 같은 group의 비대표 모델에 base 레이어를 옮겨 얹음
- 단순 비율 확대 금지. 키포인트 기준 정렬: 상의는 양 어깨·양 골반, 하의는 골반·무릎. 어파인 또는 구간별 변형
- 원본 모델 사진 위에 합성해서 저장. AI 생성 없음, 개당 수 초 목표

### 5. 검증 출력
- out/<폴더>/compare/에 [base 결과 | 옮겨 얹은 결과] 나란히 저장
- 옮긴 결과마다 어깨·골반 정렬 오차(px) 로그 출력

### 6. 유지
- tryon_mmdit.py MPS 수정 유지
- catalog.json 형식 유지, 모델 id·group 필드만 추가

### 7. 나중 단계 (지금 구현 금지)
- 상품 실측 사이즈(총장, 어깨너비)로 레이어 길이 보정

### 예상되는 실패 지점
- 소매·밑단 끝 어긋남 (팔 길이·각도 차이)
- base 모델 몸의 주름·그림자가 그대로 옮겨감 → 체형 차이가 크면 어색. 그룹을 잘게 나눌 것
- 상의·하의 레이어 조합 시 겹치는 부분(넣어 입기, 아우터) 어색할 수 있음
- 원래 옷 테두리 잔존(mac-test에서 확인) → 원본 옷 영역 마스크를 약간 확장하는 보정 검토

## 작업 규칙
- 수정 후 반드시 git commit + push (다른 PC와 동기화).
- vendor 코드 수정은 이 파일의 "이미 적용한 수정"에 기록.
- 새 테스트 결과는 "지금까지 테스트 결과" 표에 추가.

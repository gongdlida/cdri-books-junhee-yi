# 디자인 시스템

화면을 만들 때 쓰는 색, 글자, 배치와 공용 컴포넌트의 규칙을 정한다. `apps`의 모든 화면, `packages/ui`, `packages/config-tailwind`에 적용한다.

값은 [Figma 스타일 가이드](https://www.figma.com/design/VHM0w7IBWLaaCJp0l9Mkff/certicos-Books?node-id=753-96)를 따르고, 같은 값을 [`packages/config-tailwind/theme.css`](./packages/config-tailwind/theme.css)에 정의한다. 값을 바꿀 때는 두 곳을 함께 고친다.

- [토큰](#토큰): 색, 글자, 그림자, 모서리, 스켈레톤, 판매 상태, 상세보기의 움직임, 다이얼로그, 토스트
- [배치](#배치): Figma를 화면 구조로 옮기는 방법, 간격과 높이
- [공용 컴포넌트](#공용-컴포넌트)
- [접근성](#접근성)
- [Tailwind](#tailwind)

## 토큰

| 규칙 | 근거 |
| --- | --- |
| 색은 CSS의 `:root`에, 쓰임과 글자와 그림자와 간격은 `@theme inline`에 둔다 | 우리 결정. [다른 변수를 가리키는 토큰](https://tailwindcss.com/docs/theme#referencing-other-variables) |
| 토큰마다 이 문서의 표에 Figma 이름과 쓰는 곳을 함께 적는다 | 우리 결정 |
| 색과 쓰임을 나눈다. 색 이름은 색만 가리키고, 컴포넌트에서는 쓰임 이름만 쓴다 | 우리 결정 |
| Tailwind의 기본 색을 끈다. `@theme`에 `--color-*: initial`을 둔다 | 우리 결정. [기본 색 끄기](https://tailwindcss.com/docs/colors) |
| 클래스로 정하는 색, 글자, 그림자는 토큰에 있는 것만 쓴다. Figma에서 내보낸 아이콘과 그림의 색은 [아이콘과 그림](#아이콘과-그림)의 표를 따른다. 모서리는 Tailwind 기본 단위를 쓰고, 간격은 [배치](#배치)를 따른다 | 우리 결정 |
| 글자는 아래 표의 클래스 하나로 쓰고, 굵기 클래스를 따로 붙이지 않는다. 클래스에 크기, 행간, 굵기가 모두 들어 있다 | 우리 결정 |

### 색

회색은 숫자가 클수록 진하다. 컴포넌트에서는 클래스를 쓴다. CSS에는 `--grey-700`처럼 정의한다.

| 색 | 값 | 클래스 | Figma 이름 |
| --- | --- | --- | --- |
| `grey-700` | #1A1E27 | `text-heading` | Text/Title |
| `grey-600` | #353C49 | `text-primary` | Text/Primary |
| `grey-500` | #6D7582 | `text-secondary` | Text/Secondary |
| `grey-400` | #8D94A0 | `text-subtitle`, `border-secondary` | Text/Subtitle |
| `grey-300` | #D2D6DA | `border-default`, `bg-hover` | 이름 없음 |
| `grey-100` | #F2F4F6 | `bg-secondary` | Palette/LightGray |
| `blue` | #4880EE | `text-accent`, `bg-primary`, `border-primary`, `outline-focus` | Palette/Primary |
| `red` | #E84118 | `text-favorite` | Red |
| `white` | #FFFFFF | `text-inverse`, `bg-page`, `stroke-favorite` | Palette/White |
| `black` | #222222 | `bg-toast`, `bg-overlay`, `text-favorite-empty` | Palette/Black |

### 쓰임

클래스마다 어디에 쓰는지 정한다.

| 클래스 | 토큰 | 색 | 쓰는 곳 |
| --- | --- | --- | --- |
| `text-heading` | `--text-color-heading` | `grey-700` | 페이지 제목 |
| `text-primary` | `--text-color-primary` | `grey-600` | 기본 글자 |
| `text-secondary` | `--text-color-secondary` | `grey-500` | 저자, 출판사, `상세보기`, 페이지 번호 |
| `text-subtitle` | `--text-color-subtitle` | `grey-400` | 검색창 안내, `상세검색`, 검색 기록, 검색 조건 목록, `원가`와 `할인가` 이름표 |
| `text-inverse` | `--text-color-inverse` | `white` | 파란 버튼과 토스트의 글자, 표지 위의 판매 상태 |
| `text-accent` | `--text-color-accent` | `blue` | 건수의 숫자, 현재 페이지 번호, `판매처 확인` |
| `text-favorite` | `--text-color-favorite` | `red` | 찜한 책의 하트 |
| `text-favorite-empty` | `--text-color-favorite-empty` | `black` | 찜하지 않은 책의 하트. 투명도 45% |
| `stroke-favorite` | `--stroke-favorite` | `white` | 하트의 테두리 |
| `bg-page` | `--background-color-page` | `white` | 화면, 팝업, 다이얼로그, 검색 조건 목록, 화면 아래에 붙은 버튼의 뒤, `판매처 확인` |
| `bg-primary` | `--background-color-primary` | `blue` | `구매하기`, `판매처 없음`, `검색하기` |
| `bg-secondary` | `--background-color-secondary` | `grey-100` | 검색창, `상세보기`, 스켈레톤, 표지를 불러오지 못한 빈 칸 |
| `bg-toast` | `--background-color-toast` | `black` | 토스트 |
| `bg-hover` | `--background-color-hover` | `grey-300` | 마우스를 올린 검색 기록의 줄. 투명도와 함께 `bg-hover/50`으로 쓴다 |
| `bg-overlay` | `--background-color-overlay` | `black` | 다이얼로그 뒤의 화면은 `bg-overlay/45`, 품절되거나 절판된 책의 표지는 `bg-overlay/65`로 쓴다 |
| `border-default` | `--border-color-default` | `grey-300` | 목록 구분선, 검색 조건의 밑줄 |
| `border-secondary` | `--border-color-secondary` | `grey-400` | `상세검색` |
| `border-primary` | `--border-color-primary` | `blue` | 메뉴와 입력창의 밑줄, `판매처 확인` |
| `outline-focus` | `--outline-color-focus` | `blue` | 키보드로 선택한 표시. 입력창에는 쓰지 않는다 |

- 토스트와 페이지 번호는 시안에 없어 스타일 가이드의 색으로 정했다.
- 글자, 배경, 테두리로 나누는 토큰 이름(`--text-color-*` 등)과 그림의 선에 쓰는 `--stroke-*`는 Tailwind 4.3.5에서 동작하는 것을 확인했지만 공식 문서에서는 찾지 못했다. Tailwind 버전을 올릴 때 다시 확인한다.

### 굵기

세 가지만 쓴다.

| 이름 | 값 | Figma 굵기 | 쓰는 곳 |
| --- | --- | --- | --- |
| `bold` | 700 | Bold | 제목, 가격 |
| `regular` | 500 | Medium | 본문, 버튼 |
| `light` | 350 | 이름 없음 | 취소선을 그은 원가 |

### 글자

이름은 `text-종류-크기-굵기`다. 네 자리를 항상 모두 적는다.

| 클래스 | 크기 | 행간 | 굵기 | Figma 이름 | 쓰는 곳 |
| --- | --- | --- | --- | --- | --- |
| `text-title-lg-bold` | 24px | 24px | 700 | Title1 | 로고 |
| `text-title-md-bold` | 22px | 24px | 700 | Title2 | 페이지 제목 |
| `text-title-sm-bold` | 18px | 18px | 700 | Title3 | 책 제목, 가격 |
| `text-title-sm-light` | 18px | 18px | 350 | 이름 없음 | 취소선을 그은 원가 |
| `text-body-lg-regular` | 20px | 20px | 500 | Body1 | 헤더 메뉴 |
| `text-body-md-regular` | 16px | 16px | 500 | Caption | 버튼, 검색창, 검색 기록, 건수, 토스트 |
| `text-body-sm-bold` | 14px | 14px | 700 | Body2 Bold | `책 소개` 제목, 고른 검색 조건, 표지 위의 판매 상태 |
| `text-body-sm-regular` | 14px | 14px | 500 | Body2 | 저자, 출판사, `상세검색`, 팝업 |
| `text-body-xs-regular` | 10px | 10px | 500 | Small | 책 소개, `원가` 이름표 |

- 종류는 `title`과 `body`, 크기는 `lg`, `md`, `sm`, `xs`다. 표에 없는 조합을 쓰려면 먼저 이 표에 추가한다.
- `regular`는 CSS에서 흔히 쓰는 400이 아니라 시안의 본문 굵기인 500이다.
- 행간과 굵기는 글자 토큰에 [딸린 변수](https://tailwindcss.com/docs/font-size)로 준다. 예) `--text-title-sm-bold--line-height`, `--text-title-sm-bold--font-weight`
- 글꼴은 `--font-sans`에 Noto Sans KR로 둔다. 350을 표현할 수 있도록 가변 글꼴로 불러온다. 자간은 모두 0%다.
- 책 소개는 여러 줄이라 `leading-16`을 더해 시안의 행간 16px로 쓴다.
- 펼친 책의 저자와 출판사는 여러 줄이 될 수 있어 `leading-22`를 더해 시안의 행간 22px로 쓴다.
- 안내 화면의 문구는 좁은 화면에서 두 줄이 되므로 `leading-24`를 더해 행간 24px로 쓴다.
- 책 제목은 두 줄 이상이 될 수 있어 `leading-24`를 더해 행간 24px로 쓴다. 시안에 없어 정했다.
- 한 줄 글자는 시안의 화면에 22~26px로 된 행간이 있어도 위 표의 행간으로 맞춘다.

### 그림자, 모서리, 버튼 상태

- 팝업, 다이얼로그, 검색 조건 목록의 그림자는 `--shadow-popup`이다. #979797 15%, 아래로 4px, 흐림 14px, 퍼짐 6px.
- 검색 조건 목록의 그림자와 모서리는 시안(`744:156`)과 다르게 팝업과 같게 정했다.
- 모서리는 버튼, 팝업, 다이얼로그, 검색 조건 목록 `rounded-lg`(8px), 검색 기록이 열린 검색창 `rounded-3xl`(24px), 검색창 `rounded-full`이다.
- 버튼에 마우스를 올리면 투명도를 80%로, 누를 수 없으면 40%로 바꾼다. 색은 바꾸지 않는다. 시안에 없어 정했다.
- 검색 기록은 마우스를 올리면 투명도 대신 그 줄 전체의 배경색을 `bg-hover/50`으로 바꾼다. 목록의 왼쪽 끝부터 오른쪽 끝까지 모서리를 둥글리지 않고 채운다. 누를 수 있는 영역이라는 것을 알 수 있도록 요청자가 정했다.
- 키보드로 선택한 것은 2px 띄운 파란색 2px 테두리로 보여준다. `theme.css`에서 모든 화면에 적용하므로 컴포넌트마다 정하지 않는다. 시안에 없어 정했다.
- 입력창에는 테두리를 두지 않고 글자를 넣는 자리의 커서로 보여준다. 검색 기록이 열렸을 때 테두리가 어색해 요청자가 정했다. WCAG의 설명은 글자 입력창의 커서를 [포커스가 보이는 예](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)로 든다.
- 시안의 색은 글자 대비가 모자라도 그대로 쓰고 README에 밝힌다.
- 값은 2026-12-26에 Figma의 `Style`과 화면에서 확인했다.

### 아이콘과 그림

기본 표지를 뺀 파일은 Figma에서 내보낸다. 아이콘은 `packages/ui`의 `icons` 폴더에, 이 앱에서만 쓰는 책 그림은 `apps/web/public`에 둔다.

| 이름 | 쓰는 곳 | 색 |
| --- | --- | --- |
| 하트(`like/fill`) | 찜 버튼 | 찜하지 않은 책은 `text-favorite-empty/45`, 찜한 책은 `text-favorite`. 테두리는 둘 다 `stroke-favorite` |
| 돋보기 | 검색창 | 내보낸 파일의 색 |
| 닫기, 24px | 검색 기록 삭제, 검색 초기화 | 내보낸 파일의 색(#222222) |
| 닫기, 20px | 상세 검색 팝업 | 내보낸 파일의 색(#B1B8C0) |
| 화살표 | `상세보기`, 검색 조건 | 내보낸 파일의 색 |
| 책 그림 | 빈 상태 | 내보낸 파일의 색 |
| 펼친 책 | 기본 표지. 표지가 없거나 불러오지 못한 책 | 배경 `bg-secondary`, 선 `text-subtitle`. 시안에 없어 새로 그렸다. 그림까지 불러오지 못하는 일이 없게 파일로 받지 않고 코드로 그린다 |

### 스켈레톤

불러오는 동안 글자, 그림, 버튼의 자리에 두는 막대다. 폭과 높이는 그 자리에 올 것에 맞춘다. 시안에 없어 정했다. 어느 화면에 몇 줄을 두는지는 각 기능정의서를 따른다.

| 항목 | 값 |
| --- | --- |
| 색 | `bg-secondary` |
| 모서리 | `rounded-lg`(8px) |
| 움직임 | Tailwind의 `animate-pulse`. 2초마다 투명도가 50%로 낮아졌다가 돌아온다 |

- 기기에서 움직임 줄이기를 켰으면 `motion-reduce:animate-none`으로 움직이지 않게 한다.

### 판매 상태

품절되거나 절판된 책의 표지에 겹쳐 보여준다. 시안에 없어 요청자가 정했다. 언제 보여주는지는 [도서 항목](apps/web/features/book/shared/spec.md#기능)을 따른다.

| 항목 | 값 |
| --- | --- |
| 표지 | 전체를 `bg-overlay/65`로 덮는다. 흰 표지에서도 글자 대비가 5.0이다 |
| 글자 | 표지의 가운데에 `text-body-sm-bold`, `text-inverse`로 둔다 |
| 하트 | 어둡게 덮은 것보다 위에 둔다 |
| `판매처 확인` | 바탕 `bg-page`, 테두리 1px `border-primary`, 글자 `text-accent`. 크기는 `구매하기`와 같다. 가격이 없는 책의 `판매처 확인`도 같다 |

### 상세보기의 움직임

펼치고 접을 때 항목의 높이가 0.2초 동안 부드럽게 바뀐다. 시안에 없어 요청자가 정했다. 기기에서 움직임 줄이기를 켰으면 바로 바뀐다.

### 다이얼로그

화면 가운데에 띄워 계속할지 묻는다. 시안에 없어 정했다. 문장은 해요체로 쓴다. 언제 무엇을 묻는지는 각 기능정의서를 따른다.

| 항목 | 값 |
| --- | --- |
| 폭 | 최대 320px이다. 좁은 화면에서는 양옆에 16px을 남긴다 |
| 글자 | `text-title-sm-bold`에 `leading-24`를 더해 가운데에 둔다 |
| 버튼 | 왼쪽에 지금 상태를 지키는 버튼(`취소`, `유지`)을 `secondary`로, 오른쪽에 계속하는 버튼을 `primary`로 둔다. 폭은 같다 |
| 간격 | 안쪽 여백 24px, 문장의 위아래 여백 10px, 문장과 버튼 사이 24px, 버튼 사이 8px |
| 뒤의 화면 | `bg-overlay/45`로 덮는다 |
| 움직임 | 없다. 바로 나타나고 사라진다 |

- 열면 왼쪽 버튼을 선택해 둔다. Enter를 이어서 눌러도 계속하지 않는다.

### 토스트

시안에 없어 요청자가 정했다. 문구와 사라지는 때는 [도서 항목](apps/web/features/book/shared/spec.md#찜을-저장하지-못했을-때)을 따른다.

| 항목 | 값 |
| --- | --- |
| 자리 | 화면 아래의 가운데. 아래 끝에서 24px 띄운다. 768px보다 좁은 화면에서 펼친 책의 버튼이 화면 아래에 붙어 있으면 그 버튼에서 16px 위에 띄운다 |
| 폭 | 글자 길이에 맞추고 최대 480px이다. 좁은 화면에서는 양옆에 16px을 남긴다 |
| 글자 | `text-body-md-regular`에 `leading-24`를 더해 행간 24px로 쓴다 |
| 긴 문구 | 줄을 바꿔 전부 보여준다. 뒤를 자르면 `찜하지 못했어요`가 보이지 않는다 |
| `다시 시도` | 문구 오른쪽에 밑줄 있는 `text-inverse` 글자로 둔다 |
| 모서리 | `rounded-lg`(8px) |
| 간격 | 안쪽 여백은 위아래 16px, 양옆 20px. 문구와 `다시 시도` 사이 16px |
| 움직임 | 없다. 바로 나타나고 사라진다 |

## 배치

`absolute`와 `fixed`를 쓰지 말라는 규칙이 아니라, **Figma의 좌표를 화면 구조로 옮기지 말라**는 규칙이다.

### 핵심 규칙

Figma의 `x`, `y`, `width`, `height`는 디자인을 이해하는 근거로만 보고, 실제 화면의 배치 기준으로 쓰지 않는다.

| 규칙 | 근거 |
| --- | --- |
| Figma의 자동 배치는 `flex`, `grid`, `gap`, `padding`, `min-h`, `w-full`, `max-w-*`, `minmax`, `aspect-ratio`로 다시 해석한다 | 우리 결정 |
| Figma 화면의 고정 크기를 페이지의 높이나 화면 폭으로 옮기지 않는다 | 우리 결정 |
| 카드, 구역, 목록, 페이지의 내용을 Figma 좌표에 따라 `top`, `left`, `right`, `bottom`으로 배치하지 않는다 | 우리 결정 |
| 높이는 고정하지 않고 안쪽 여백, 간격, 최소 높이, 이미지의 비율로 정해지게 한다 | 우리 결정 |
| 완성한 화면이 320px 폭에서 동작하는지 확인한다 | 우리 결정 |

### `absolute`와 `fixed`를 쓸 수 있는 곳

실제 동작이나 일부를 겹치는 것을 나타낼 때만 쓴다.
- 토스트, 하단 메뉴, 떠 있는 버튼, 서랍, 대화 상자, 팝업, 툴팁처럼 위에 겹치는 것
- 범위가 정해진 부모 안의 작은 배지, 겹친 아이콘, 체크 표시, 닫기 버튼, 선택 표시, 장식
- 부모의 크기가 안정적이고, 배치한 요소가 주변 배치에 영향을 주지 않는 컴포넌트 안쪽 정렬

### 하지 않는 것

- 페이지, 카드, 구역, 목록, 차트의 구조를 `absolute top-* left-*`로 만들기
- Figma의 `x`, `y` 값을 Tailwind 간격으로 바로 바꾸기
- 늘어나거나 줄바꿈되어야 하는 컴포넌트에 Figma의 폭과 높이를 고정 크기로 옮기기
- 부모의 폭이 바뀌어도 맞춰지지 않는 차트나 그림
- 휴대폰의 상태 표시줄, 홈 표시, 기기 테두리를 화면 요소로 만들기. 여백이 필요하면 `safe-area` CSS 변수를 쓴다

### 확인 목록

- 320px 폭에서 배치가 동작한다.
- 주요 구조가 Figma 좌표가 아니라 `flex`, `grid`, 문서 흐름으로 되어 있다.
- 남은 `absolute`와 `fixed`에는 겹치기, 장식, 컴포넌트 안쪽 정렬이라는 분명한 목적이 있다.
- 지원하는 가장 작은 화면에서 글자가 겹치거나 넘치지 않는다.

### 간격과 높이 토큰

| 토큰 | 값 | 쓰는 곳 |
| --- | --- | --- |
| `--spacing` | 1px | 간격과 안쪽 여백. `gap-16`은 16px이다 |
| `--spacing-control-sm` | 36px | `상세검색`, `검색하기`의 최소 높이. `min-h-control-sm` |
| `--spacing-control-md` | 48px | `구매하기`, `상세보기`의 최소 높이. `min-h-control-md` |
| `--spacing-control-lg` | 50px | 검색창의 최소 높이. `min-h-control-lg` |

### 요소별 배치

간격은 2026-12-26에 Figma에서 쟀다. 검색 기록, 상세 검색 팝업, 검색 조건은 2026-12-28에 쟀다.

접힌 항목의 저자의 자리는 시안과 다르다. 요청자가 "정보의 표기 위치가 예측 가능하도록" 정했다. 출판사는 시안에 없고, 저자와 같은 모양으로 저자 아래에 둔다.

하트의 테두리, 찜하지 않은 책의 하트 색, 접힌 책의 하트 크기는 시안과 다르다. 시안의 빈 하트는 `#DADADA` 선이고 접힌 책에서는 16px이다. 요청자가 "찜이 잘 보이지 않음"을 이유로 정했다. 펼친 표지의 폭도 시안의 210px과 다르다. 하트가 그림 안에 들어오도록 칸을 그림의 비율에 맞췄다.

검색창의 폭은 시안의 480px과 다르다. 이유는 문서 맵의 D-16에 있다. 상세 검색 팝업도 시안처럼 버튼의 가운데가 아니라 오른쪽 끝에 맞춘다. 가운데에 맞추면 목록의 오른쪽 끝을 넘는다.

| 요소 | 폭과 높이 | 간격 |
| --- | --- | --- |
| 검색창 | 화면 폭과 상관없이 남는 폭을 채운다 | `상세검색`과 16px. 초기화 버튼은 검색창 안의 오른쪽 끝에서 25px |
| 접힌 항목의 `구매하기`, `상세보기` | 두 버튼의 폭을 같게 한다. 최소 122px. 이름이 가장 긴 `판매처 확인`이 테두리까지 들어가는 폭이다 | 양옆 안쪽 여백 20px, 버튼 사이 8px |
| 펼친 항목의 `구매하기`, `상세보기` | 768px부터 `구매하기`는 폭 240px이고, `상세보기`는 접힌 항목과 폭과 자리가 같다. 그보다 좁은 화면에서는 두 버튼의 폭이 같다. 높이는 둘 다 48px | 화면 아래에 붙어 있을 때는 배경 `bg-page`에 위아래 안쪽 여백 16px |
| 접힌 항목 | 제목, 저자, 출판사가 남는 폭을 채운다. 화면 폭과 상관없이 이 순서로 한 줄에 하나씩 둔다. 높이는 내용에 따른다 | 위아래 안쪽 여백 16px, 표지와 글 사이 48px, 제목, 저자, 출판사 사이 8px. 768px부터 표지와 글을 위쪽에 맞추고, 금액과 버튼은 표지의 세로 가운데에 둔다 |
| 펼친 항목 | 책 소개가 남는 폭을 채운다. 높이는 책 소개 길이에 따른다 | 위 안쪽 여백 24px, 아래 40px, 표지와 글 사이 32px. 768px부터 왼쪽 안쪽 여백은 54px이고, 글은 표지의 위쪽 끝보다 20px 아래에서 시작한다 |
| 표지 | 접힘은 최대 48px에 비율 48:68, 펼침은 최대 193px에 비율 120:174 | 하트는 오른쪽 위에 겹친다. 접힘은 그림 18px을 위와 오른쪽에서 2px, 펼침은 그림 24px을 8px 띄운다 |
| 검색 기록 | 검색창과 같은 폭으로 검색창의 배경이 아래로 이어진다. 높이는 기록의 수에 따르고, 입력란 아래로 최대 227px(기록 5개 반)이다. 넘으면 목록 안에서 스크롤한다. 한 줄의 높이는 40px이고, 줄 안에 누를 수 없는 틈이 없게 검색어와 삭제 버튼이 줄을 나눠 채운다 | 글자의 자리는 시안과 같다. 첫 줄은 입력란의 7px 아래에서 시작하고, 줄 사이는 띄우지 않는다. 아래 안쪽 여백 16px. 삭제 그림은 오른쪽 끝에서 25px 띄우고, 검색어의 왼쪽은 입력란의 글자와 맞춘다 |
| 상세 검색 팝업 | 768px부터 360px. 그보다 좁은 화면의 폭과 가로 위치는 기능정의서의 모바일 배치를 따른다. 높이는 내용에 따른다 | 안쪽 여백은 위아래 36px, 양옆 24px. `상세검색`의 15px 아래에 겹치고, 768px부터 오른쪽 끝을 `상세검색`의 오른쪽 끝에 맞춘다. 닫기는 위와 오른쪽 끝에서 8px, 조건과 입력란 사이 4px, 입력란과 `검색하기` 사이 16px |
| 검색 조건 | 폭 100px. 목록의 폭도 같고, 항목의 높이는 최소 30px이다 | 글자의 왼쪽 안쪽 여백 8px, 조건과 목록 사이 6px |
| 페이지 | 최대 폭은 문서 맵의 공통 규칙(D-16)을 따른다 | 헤더와 제목 사이 80px, 검색창과 건수 사이 24px, 건수와 목록 사이 36px |

## 공용 컴포넌트

| 규칙 | 근거 |
| --- | --- |
| 공용 컴포넌트는 값과 동작을 props로만 받고, 데이터를 직접 요청하지 않는다 | 우리 결정 |
| 화면을 만들 때 `packages/ui`의 컴포넌트를 먼저 쓰고, 없으면 [두는 곳](#두는-곳)의 기준에 따라 만든다 | 우리 결정 |
| Base UI에 있는 컴포넌트는 Base UI로 만든다 | 우리 결정 |
| `variant`와 `size`의 스타일은 cva로 정의한다 | 우리 결정 |
| 버튼 모양의 링크는 `Button`이 아니라 링크에 `buttonVariants`를 입혀 만든다 | [shadcn/ui](https://ui.shadcn.com/docs/components/base/button)와 [Base UI](https://base-ui.com/react/components/button)의 권장. Base UI의 `Button`은 항상 `role="button"`을 붙여 화면 낭독기가 링크를 버튼으로 읽는다 |
| 열림, 선택 같은 상태의 모양은 Base UI의 `data-*` 속성으로 정한다 | [Base UI 스타일링](https://base-ui.com/react/handbook/styling) |
| 공용 컴포넌트는 `className`을 받고 `cn`으로 합친다. 겹치면 쓰는 쪽의 클래스가 남는다 | 우리 결정 |
| 글자, 높이, 그림자 토큰을 추가하면 `cn`의 설정에도 추가한다 | 우리 결정. 등록하지 않은 글자 크기는 글자색과 같은 종류로 처리되어 둘 중 하나가 사라진다 |
| 공용 컴포넌트에 페이지의 바깥 여백, 화면 크기, 부모의 배치를 정해 두지 않는다 | 우리 결정 |
| 입력창은 글자를 조합하는 중에 눌린 Enter를 넘기지 않는다 | 우리 결정. 한글의 마지막 글자가 한 번 더 입력되는 것을 막는다 |

- `packages/ui`가 Next.js에 의존하는 것은 ESLint가 막는다.
- `cn`의 설정에 빠진 토큰이 있으면 `check:tokens`가 막는다.
- 입력창의 이름은 `label`로 위에 보여준다. 시안처럼 이름이 보이지 않는 입력창에는 `aria-label`을 넣는다. `label`의 모양은 시안에 없어 정했다.
- 버튼의 폭은 놓는 화면에서 `className`으로 정한다. 예) `className='w-full'`

### 두는 곳

컴포넌트를 둘 곳은 독립적으로 쓸 수 있는지에 따라 정한다. 여러 도메인이 함께 쓰는 것은 [기능 폴더](.agents/skills/architecture/references/features.md)를 따른다.

| 기준 | 두는 곳 | 근거 |
| --- | --- | --- |
| 애플리케이션 기능과 별개로 독립 사용 가능 | `packages/ui` | 우리 결정 |
| 한 도메인에 속하고 두 화면 이상에서 사용 | 그 도메인의 `shared` 폴더 | 우리 결정 |
| 한 화면에서만 사용 | 그 화면의 폴더 | 우리 결정 |

### 폴더

컴포넌트마다 폴더를 하나씩 두고, 폴더와 `.tsx` 파일의 이름은 대문자로 시작한다. 함께 쓰는 파일은 그 폴더에 모은다.

```
packages/ui/
├── components/
│   └── Button/
│       ├── Button.tsx            컴포넌트
│       ├── button.variants.ts    모양의 종류 (cva)
│       └── Button.stories.tsx    Storybook
├── icons/                        아이콘
└── lib/cn.ts                     클래스 합치기
```

## 접근성

어기면 경고만 하고 오류로 막지 않는다. WCAG는 2.2 버전의 기준이고, W3C 안내는 권장하는 방법이다.

| 규칙 | 근거 |
| --- | --- |
| 모든 기능을 키보드로 쓸 수 있다 | [WCAG 2.1.1 (A)](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) |
| 버튼에 이름, 역할, 켜짐 상태가 있다 | [WCAG 4.1.2 (A)](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) |
| 입력창에 이름표나 안내가 있다 | [WCAG 3.3.2 (A)](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html) |
| 포커스가 눈에 보인다 | [WCAG 2.4.7 (AA)](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) |
| 화면에서 바뀐 결과를 포커스 이동 없이 알 수 있다 | [WCAG 4.1.3 (AA)](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) |
| 누를 수 있는 영역은 24×24px 이상이다. 그림이 더 작으면 영역만 넓힌다 | [WCAG 2.5.8 (AA)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |
| 320px에서 가로 스크롤이 없다 | [WCAG 1.4.10 (AA)](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) |
| 켜고 끄는 버튼은 이름을 바꾸지 않고 상태만 `aria-pressed`로 알린다 | [W3C 버튼 안내](https://www.w3.org/WAI/ARIA/apg/patterns/button/) |
| 펼치고 접는 버튼의 상태는 `aria-expanded`로 알린다 | [W3C 펼침 안내](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) |

## Tailwind

어기면 경고만 하고 오류로 막지 않는다.

| 규칙 | 근거 |
| --- | --- |
| 클래스 이름을 문자열로 조립하지 않는다 | [클래스를 찾는 방식](https://tailwindcss.com/docs/detecting-classes-in-source-files) |
| 서로 충돌하는 클래스를 함께 쓰지 않는다 | [유틸리티 클래스](https://tailwindcss.com/docs/styling-with-utility-classes) |
| 접두사가 없는 클래스를 모바일 기준으로 쓴다 | [반응형](https://tailwindcss.com/docs/responsive-design) |
| 정의하지 않은 클래스를 쓰지 않는다 | 우리 결정. 이름을 잘못 써도 오류 없이 스타일만 빠진다 |

# 디자인 시스템

화면을 만들 때 쓰는 색, 글자, 배치와 공용 컴포넌트의 규칙을 정한다. `apps`의 모든 화면, `packages/ui`, `packages/config-tailwind`에 적용한다. 한 앱의 화면에만 해당하는 모양과 배치는 여기에 적지 않고 그 앱의 `docs/design.md`에 적는다.

값은 [Figma 스타일 가이드](https://www.figma.com/design/VHM0w7IBWLaaCJp0l9Mkff/certicos-Books?node-id=753-96)를 따르고, 같은 값을 [`packages/config-tailwind/theme.css`](./packages/config-tailwind/theme.css)에 정의한다. 값을 바꿀 때는 두 곳을 함께 고친다.

- [토큰](#토큰): 색, 글자, 그림자, 모서리, 스켈레톤, 다이얼로그, 토스트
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
| 클래스로 정하는 색, 글자, 그림자는 토큰에 있는 것만 쓴다. Figma에서 내보낸 아이콘과 그림은 [내보낸 파일의 색](#아이콘과-그림)을 쓴다. 모서리는 Tailwind 기본 단위를 쓰고, 간격은 [배치](#배치)를 따른다 | 우리 결정 |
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
| `text-secondary` | `--text-color-secondary` | `grey-500` | 보조 정보, `secondary` 버튼, 입력창의 이름, 페이지 번호 |
| `text-subtitle` | `--text-color-subtitle` | `grey-400` | 입력창 안내, `outline`과 `text` 버튼, 선택 목록, 이름표 |
| `text-inverse` | `--text-color-inverse` | `white` | `primary` 버튼과 토스트의 글자, 어둡게 덮은 그림 위의 글자 |
| `text-accent` | `--text-color-accent` | `blue` | 강조하는 숫자, 현재 페이지 번호, `primaryOutline` 버튼 |
| `text-favorite` | `--text-color-favorite` | `red` | 켜진 하트 |
| `text-favorite-empty` | `--text-color-favorite-empty` | `black` | 꺼진 하트. 투명도 45% |
| `stroke-favorite` | `--stroke-favorite` | `white` | 하트의 테두리 |
| `bg-page` | `--background-color-page` | `white` | 화면, 팝업, 다이얼로그, 선택 목록, `primaryOutline` 버튼 |
| `bg-primary` | `--background-color-primary` | `blue` | `primary` 버튼 |
| `bg-secondary` | `--background-color-secondary` | `grey-100` | 둥근 입력창, `secondary` 버튼, 스켈레톤, 그림을 불러오지 못한 빈 칸 |
| `bg-toast` | `--background-color-toast` | `black` | 토스트 |
| `bg-hover` | `--background-color-hover` | `grey-300` | 마우스를 올린 목록의 줄. 투명도와 함께 `bg-hover/50`으로 쓴다 |
| `bg-overlay` | `--background-color-overlay` | `black` | 다이얼로그 뒤의 화면은 `bg-overlay/45`, 글자를 겹치려고 어둡게 덮는 그림은 `bg-overlay/65`로 쓴다 |
| `border-default` | `--border-color-default` | `grey-300` | 목록 구분선, 선택 상자의 밑줄 |
| `border-secondary` | `--border-color-secondary` | `grey-400` | `outline` 버튼 |
| `border-primary` | `--border-color-primary` | `blue` | 현재 메뉴와 입력창의 밑줄, `primaryOutline` 버튼 |
| `outline-focus` | `--outline-color-focus` | `blue` | 키보드로 선택한 표시. 입력창에는 쓰지 않는다 |

- 토스트와 페이지 번호는 시안에 없어 스타일 가이드의 색으로 정했다.
- 글자, 배경, 테두리로 나누는 토큰 이름(`--text-color-*` 등)과 그림의 선에 쓰는 `--stroke-*`는 Tailwind 4.3.5에서 동작하는 것을 확인했지만 공식 문서에서는 찾지 못했다. Tailwind 버전을 올릴 때 다시 확인한다.

### 굵기

세 가지만 쓴다.

| 이름 | 값 | Figma 굵기 | 쓰는 곳 |
| --- | --- | --- | --- |
| `bold` | 700 | Bold | 제목, 강조하는 값 |
| `regular` | 500 | Medium | 본문, 버튼 |
| `light` | 350 | 이름 없음 | 취소선을 그은 글자 |

### 글자

이름은 `text-종류-크기-굵기`다. 네 자리를 항상 모두 적는다.

| 클래스 | 크기 | 행간 | 굵기 | Figma 이름 | 쓰는 곳 |
| --- | --- | --- | --- | --- | --- |
| `text-title-lg-bold` | 24px | 24px | 700 | Title1 | 로고 |
| `text-title-md-bold` | 22px | 24px | 700 | Title2 | 페이지 제목 |
| `text-title-sm-bold` | 18px | 18px | 700 | Title3 | 항목의 제목, 강조하는 값 |
| `text-title-sm-light` | 18px | 18px | 350 | 이름 없음 | 취소선을 그은 글자 |
| `text-body-lg-regular` | 20px | 20px | 500 | Body1 | 헤더 메뉴 |
| `text-body-md-regular` | 16px | 16px | 500 | Caption | 버튼, 둥근 입력창, 안내, 토스트 |
| `text-body-sm-bold` | 14px | 14px | 700 | Body2 Bold | 작은 제목, 고른 항목, 그림 위의 글자 |
| `text-body-sm-regular` | 14px | 14px | 500 | Body2 | 보조 정보, 작은 버튼, 팝업, 선택 목록 |
| `text-body-xs-regular` | 10px | 10px | 500 | Small | 작은 설명, 이름표 |

- 종류는 `title`과 `body`, 크기는 `lg`, `md`, `sm`, `xs`다. 표에 없는 조합을 쓰려면 먼저 이 표에 추가한다.
- `regular`는 CSS에서 흔히 쓰는 400이 아니라 시안의 본문 굵기인 500이다.
- 행간과 굵기는 글자 토큰에 [딸린 변수](https://tailwindcss.com/docs/font-size)로 준다. 예) `--text-title-sm-bold--line-height`, `--text-title-sm-bold--font-weight`
- 글꼴은 `--font-sans`에 Noto Sans KR로 둔다. 350을 표현할 수 있도록 가변 글꼴로 불러온다. 자간은 모두 0%다.
- 여러 줄이 될 수 있는 글자에는 `leading-*`를 더해 행간을 넓힌다. 값은 앱의 `docs/design.md`에 적는다.
- 한 줄 글자는 시안의 화면에 22~26px로 된 행간이 있어도 위 표의 행간으로 맞춘다.

### 그림자, 모서리, 버튼 상태

- 팝업, 다이얼로그, 선택 목록의 그림자는 `--shadow-popup`이다. #979797 15%, 아래로 4px, 흐림 14px, 퍼짐 6px.
- 모서리는 버튼, 팝업, 다이얼로그, 선택 목록 `rounded-lg`(8px), 둥근 입력창 `rounded-full`이다.
- 버튼에 마우스를 올리면 투명도를 80%로, 누를 수 없으면 40%로 바꾼다. 색은 바꾸지 않는다. 시안에 없어 정했다.
- 키보드로 선택한 것은 2px 띄운 파란색 2px 테두리로 보여준다. `theme.css`에서 모든 화면에 적용하므로 컴포넌트마다 정하지 않는다. 시안에 없어 정했다.
- 입력창에는 테두리를 두지 않고 글자를 넣는 자리의 커서로 보여준다. 입력창 아래로 목록이 열렸을 때 테두리가 어색해 요청자가 정했다. WCAG의 설명은 글자 입력창의 커서를 [포커스가 보이는 예](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)로 든다.
- 시안의 색은 글자 대비가 모자라도 그대로 쓴다.
- 값은 2026-12-26에 Figma의 `Style`과 화면에서 확인했다.

### 아이콘과 그림

Figma에서 내보낸 파일을 쓰고, 색도 내보낸 파일의 색을 그대로 쓴다. 여러 앱이 쓰는 아이콘은 `packages/ui`의 `icons` 폴더에, 한 앱에서만 쓰는 그림은 그 앱의 `public`에 둔다.

켜고 끄는 하트의 색만 토큰을 쓴다. 꺼진 하트는 `text-favorite-empty/45`, 켜진 하트는 `text-favorite`이고 테두리는 둘 다 `stroke-favorite`이다.

### 스켈레톤

불러오는 동안 글자, 그림, 버튼의 자리에 두는 막대다. 폭과 높이는 그 자리에 올 것에 맞춘다. 시안에 없어 정했다. 어느 화면에 몇 줄을 두는지는 각 기능정의서를 따른다.

| 항목 | 값 |
| --- | --- |
| 색 | `bg-secondary` |
| 모서리 | `rounded-lg`(8px) |
| 움직임 | Tailwind의 `animate-pulse`. 2초마다 투명도가 50%로 낮아졌다가 돌아온다 |

- 기기에서 움직임 줄이기를 켰으면 `motion-reduce:animate-none`으로 움직이지 않게 한다.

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

시안에 없어 요청자가 정했다. 문구와 사라지는 때는 각 기능정의서를 따른다.

| 항목 | 값 |
| --- | --- |
| 자리 | 화면 아래의 가운데. 아래 끝에서 24px 띄운다 |
| 폭 | 글자 길이에 맞추고 최대 480px이다. 좁은 화면에서는 양옆에 16px을 남긴다 |
| 글자 | `text-body-md-regular`에 `leading-24`를 더해 행간 24px로 쓴다 |
| 긴 문구 | 줄을 바꿔 전부 보여준다. 뒤를 자르면 무엇이 일어났는지 보이지 않는다 |
| 버튼 | 문구 오른쪽에 밑줄 있는 `text-inverse` 글자로 둔다 |
| 모서리 | `rounded-lg`(8px) |
| 간격 | 안쪽 여백은 위아래 16px, 양옆 20px. 문구와 버튼 사이 16px |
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
| `--spacing-control-sm` | 36px | 작은 버튼, 선택 상자의 최소 높이. `min-h-control-sm` |
| `--spacing-control-md` | 48px | 기본 버튼의 최소 높이. `min-h-control-md` |
| `--spacing-control-lg` | 50px | 둥근 입력창의 최소 높이. `min-h-control-lg` |

## 공용 컴포넌트

| 규칙 | 근거 |
| --- | --- |
| 공용 컴포넌트는 값과 동작을 props로만 받고, 데이터를 직접 요청하지 않는다 | 우리 결정 |
| 버튼과 입력창은 앱에서 새로 만들지 않고 공용 패키지의 것을 쓴다 | 우리 결정 |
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

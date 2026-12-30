# 버튼

누르면 동작하는 곳에 쓴다. 다른 주소로 옮기는 것은 버튼이 아니라 링크다.

## 종류

| `variant` | 모양 |
| --- | --- |
| `primary` | 파란 배경에 흰 글자 |
| `primaryOutline` | 흰 배경에 파란 테두리와 파란 글자 |
| `secondary` | 회색 배경에 회색 글자 |
| `outline` | 회색 테두리에 회색 글자 |
| `text` | 배경과 테두리 없이 글자나 그림만 |

| `size` | 최소 높이 | 글자 |
| --- | --- | --- |
| `md` | 48px | `text-body-md-regular` |
| `sm` | 36px | `text-body-sm-regular` |
| `xs` | 24px. 폭도 최소 24px | `text-body-md-regular` |

마우스를 올렸을 때와 누를 수 없을 때의 모양은 [디자인 시스템](../../../../DESIGN.md#그림자-모서리-버튼-상태)을 따른다.

## 쓰는 방법

- 버튼 모양의 링크는 `Button`이 아니라 링크에 `buttonVariants`를 입혀 만든다. [shadcn/ui](https://ui.shadcn.com/docs/components/base/button)와 [Base UI](https://base-ui.com/react/components/button)의 권장이다. Base UI의 `Button`은 항상 `role="button"`을 붙여 화면 낭독기가 링크를 버튼으로 읽는다.
- 폭은 놓는 화면에서 `className`으로 정한다. 예) `className='w-full'`
- 그림만 있는 버튼에는 `aria-label`을 넣는다.

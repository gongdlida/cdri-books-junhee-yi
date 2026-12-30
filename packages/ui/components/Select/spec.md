# 선택 목록

정해진 항목 중 하나를 고르는 곳에 쓴다.

## 모양

| 항목 | 값 |
| --- | --- |
| 고른 값 | `text-body-sm-bold`, 밑줄 `border-default`, 최소 높이 36px. 오른쪽 끝에 화살표를 둔다 |
| 목록 | 고른 값과 폭이 같고 6px 아래에 띄운다. 배경 `bg-page`, 모서리 `rounded-lg`, 그림자 `shadow-popup` |
| 목록의 항목 | `text-body-sm-regular`, `text-subtitle`, 최소 높이 30px |

## 동작

- 목록에는 고르지 않은 나머지만 보여준다.
- 목록에서 직접 골랐을 때만 `onChange`를 부른다.

## 쓰는 방법

- 이름이 화면에 보이지 않으므로 `aria-label`을 넣는다.
- 폭은 놓는 화면에서 `className`으로 정한다. 목록의 폭도 함께 바뀐다.

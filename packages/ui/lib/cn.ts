import { extendTailwindMerge } from 'tailwind-merge'

// 등록하지 않은 글자 크기는 글자색과 같은 종류로 처리되어 둘 중 하나가 사라진다.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        'title-lg-bold',
        'title-md-bold',
        'title-sm-bold',
        'title-sm-light',
        'body-lg-regular',
        'body-md-regular',
        'body-sm-bold',
        'body-sm-regular',
        'body-xs-regular',
      ],
      shadow: ['popup'],
      spacing: ['control-sm', 'control-md', 'control-lg'],
    },
  },
})

/** 클래스를 합친다. 같은 종류가 겹치면 뒤에 온 것이 남는다. */
export const cn = (...classNames: (string | undefined)[]) => twMerge(...classNames)

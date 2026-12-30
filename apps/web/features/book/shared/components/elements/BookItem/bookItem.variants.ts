import { cva } from 'class-variance-authority'

// 표지(68px)의 세로 가운데에 버튼(48px)이 오는 자리다. 펼친 `상세보기`도 함께 써서 눌러도 움직이지 않는다. (COMMON-03)
const ACTION_TOP = 'md:mt-10'

export const bookItemVariants = cva(
  'flex flex-col border-b border-default pt-16 md:grid md:grid-cols-[1fr_auto] md:pr-16',
  {
    variants: {
      isExpanded: {
        true: 'gap-32 pb-40 md:grid-rows-[1fr_auto_auto] md:gap-x-48 md:pl-54',
        // 접히는 동안 항목이 내용보다 높아도 내용을 맨 위에 둔다.
        false: 'gap-16 pb-16 md:content-start md:items-start md:gap-56 md:pl-48',
      },
    },
  },
)

export const infoVariants = cva('flex min-w-0', {
  variants: {
    isExpanded: {
      // 펼쳐지는 동안 글이 버튼을 밀어내지 않고 가려지게 해, 버튼이 항목의 아래 끝을 따라간다.
      true: 'min-h-0 flex-col gap-32 overflow-y-clip pt-8 md:row-span-3 md:flex-row md:items-start',
      false: 'items-start gap-16 md:gap-48',
    },
  },
})

export const textVariants = cva('flex min-w-0 flex-col', {
  variants: {
    isExpanded: {
      true: 'gap-26 md:flex-1 md:pt-20',
      false: 'flex-1 gap-8 md:flex-row md:items-start md:gap-22',
    },
  },
})

export const headingVariants = cva('flex min-w-0 flex-col gap-8', {
  variants: {
    isExpanded: {
      false: 'md:flex-1',
    },
  },
})

export const titleVariants = cva(
  'text-title-sm-bold leading-24 wrap-anywhere break-keep',
  {
    variants: {
      isExpanded: {
        false: 'line-clamp-2',
      },
      isMissing: {
        true: 'text-secondary',
      },
    },
  },
)

/** 저자와 출판사가 함께 쓴다. */
export const creditVariants = cva('text-body-sm-regular text-secondary', {
  variants: {
    isExpanded: {
      true: 'leading-22 wrap-anywhere break-keep',
      false: 'overflow-x-clip text-ellipsis whitespace-nowrap',
    },
  },
})

/** 접힌 항목의 금액을 버튼과 같은 높이에 둔다. */
export const priceVariants = cva([ACTION_TOP, 'md:flex md:h-control-md md:items-center'])

export const actionVariants = cva('grid grid-cols-2 gap-8', {
  variants: {
    isExpanded: {
      // 바깥 여백은 안쪽 여백만큼 당겨, 화면 아래에 붙지 않았을 때의 간격을 지킨다.
      true: 'sticky bottom-0 -mt-24 -mb-16 bg-page py-16 md:contents',
    },
  },
})

// 접힌 버튼이 122px보다 좁으면 이름이 긴 `판매처 확인`이 있는 책만 버튼의 자리가 어긋난다. (COMMON-06)
export const buyLinkVariants = cva('', {
  variants: {
    isExpanded: {
      true: 'md:col-start-2 md:row-start-3 md:w-240',
      false: [ACTION_TOP, 'md:min-w-122'],
    },
  },
})

export const detailButtonVariants = cva([ACTION_TOP, 'md:min-w-122'], {
  variants: {
    isExpanded: {
      true: 'md:col-start-2 md:row-start-1 md:self-start md:justify-self-end',
    },
  },
})

export const arrowVariants = cva('shrink-0', {
  variants: {
    isExpanded: {
      true: 'rotate-180',
    },
  },
})

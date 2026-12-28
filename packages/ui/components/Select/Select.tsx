import { Select as BaseSelect } from '@base-ui/react/select'

import { ArrowIcon } from '../../icons/arrowIcon'
import { cn } from '../../lib/cn'

interface SelectProps<Value extends string> {
  /** 화면에 보이지 않고 화면 낭독기만 읽는 이름 */
  'aria-label': string
  options: { value: Value; label: string }[]
  value: Value
  onChange: (value: Value) => void
  /** 고른 값을 보여주는 버튼에 적용한다. 목록의 폭도 버튼과 같다 */
  className?: string
}

/** 목록에는 고르지 않은 나머지만 보여준다. */
export const Select = <Value extends string>({
  'aria-label': label,
  options,
  value,
  onChange,
  className,
}: SelectProps<Value>) => {
  return (
    <BaseSelect.Root
      items={options}
      value={value}
      onValueChange={(nextValue, { reason }) => {
        // 고른 항목이 목록에서 빠지면 Base UI가 처음 값으로 되돌리려 해, 직접 고른 것만 받는다.
        if (nextValue !== null && reason === 'item-press') onChange(nextValue)
      }}
      modal={false}
    >
      <BaseSelect.Trigger
        aria-label={label}
        className={cn(
          'flex min-h-control-sm cursor-pointer items-center justify-between border-b border-default px-8 text-body-sm-bold',
          className,
        )}
      >
        <BaseSelect.Value />
        <ArrowIcon width={10.5} height={6} />
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner alignItemWithTrigger={false} sideOffset={6}>
          <BaseSelect.Popup className='w-(--anchor-width) rounded-lg bg-page shadow-popup'>
            {options
              .filter((option) => option.value !== value)
              .map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  className='flex min-h-30 cursor-pointer items-center px-8 text-body-sm-regular text-subtitle hover:opacity-80'
                >
                  <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
                </BaseSelect.Item>
              ))}
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  )
}

import { formatPrice } from '@/features/book/shared/transform'

interface BookPricesProps {
  /** 가격이 없는 책이면 null이다. 할인가가 없으면 salePrice가 null이다 */
  prices: { price: number; salePrice: number | null } | null
  /** 펼친 책에는 원가와 할인가를, 접힌 책에는 금액 하나를 보여준다 */
  isExpanded: boolean
}

export const BookPrices = ({ prices, isExpanded }: BookPricesProps) => {
  if (!prices) {
    return (
      <p className='text-body-sm-regular whitespace-nowrap text-secondary'>
        가격 정보 없음
      </p>
    )
  }

  const { price, salePrice } = prices
  if (!isExpanded) {
    return (
      <p className='text-title-sm-bold whitespace-nowrap'>
        {formatPrice(salePrice ?? price)}
      </p>
    )
  }

  return (
    <div className='flex flex-col items-end gap-16 whitespace-nowrap'>
      <p className='flex items-center gap-8'>
        <span className='text-body-xs-regular text-subtitle'>원가</span>
        {salePrice === null ? (
          <span className='text-title-sm-bold'>{formatPrice(price)}</span>
        ) : (
          <s className='text-title-sm-light'>{formatPrice(price)}</s>
        )}
      </p>
      {salePrice !== null && (
        <p className='flex items-center gap-8'>
          <span className='text-body-xs-regular text-subtitle'>할인가</span>
          <span className='text-title-sm-bold'>{formatPrice(salePrice)}</span>
        </p>
      )}
    </div>
  )
}

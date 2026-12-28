import { formatPrice } from '@/features/book/shared/transform'

interface BookPricesProps {
  price: number
  /** 할인가가 없으면 null이다 */
  salePrice: number | null
}

export const BookPrices = ({ price, salePrice }: BookPricesProps) => {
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

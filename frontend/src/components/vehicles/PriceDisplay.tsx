import { formatPrice } from '../../lib/format';

interface PriceDisplayProps {
  price: number;
  market: string;
  className?: string;
}

export default function PriceDisplay({
  price,
  market,
  className = '',
}: PriceDisplayProps) {
  const formatted = formatPrice(price, market);

  return (
    <span className={`font-display text-2xl text-terracotta ${className}`}>
      {formatted}
    </span>
  );
}

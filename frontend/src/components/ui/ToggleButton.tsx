import type { ReactNode } from 'react';
import Button from './Button';

interface ToggleButtonProps {
  pressed: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}

/** A button that stays filled while its choice is on */
export default function ToggleButton({ pressed, onClick, icon, children }: ToggleButtonProps) {
  return (
    <Button
      variant={pressed ? 'primary' : 'secondary'}
      size="sm"
      className="gap-2 min-h-[44px]"
      aria-pressed={pressed}
      onClick={onClick}
    >
      {icon}
      {children}
    </Button>
  );
}

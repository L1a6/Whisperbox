import { ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react';

type BadgeVariant = 'encrypted' | 'failed' | 'pending';

interface EncryptedBadgeProps {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

const config = {
  encrypted: {
    icon: ShieldCheck,
    label: 'End-to-end encrypted',
    classes: 'text-accent bg-accent-muted border-accent/20',
  },
  failed: {
    icon: ShieldX,
    label: 'Decryption failed',
    classes: 'text-danger bg-red-500/10 border-red-500/20',
  },
  pending: {
    icon: ShieldAlert,
    label: 'Encrypting…',
    classes: 'text-warning bg-yellow-500/10 border-yellow-500/20',
  },
};

export function EncryptedBadge({
  variant = 'encrypted',
  size = 'sm',
  showLabel = false,
}: EncryptedBadgeProps) {
  const { icon: Icon, label, classes } = config[variant];

  return (
    <span
      className={`
        inline-flex items-center gap-1 border rounded-full font-mono
        ${size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1'}
        ${classes}
      `}
      title={label}
    >
      <Icon className={size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'} strokeWidth={2.5} />
      {showLabel && <span>{label}</span>}
    </span>
  );
}

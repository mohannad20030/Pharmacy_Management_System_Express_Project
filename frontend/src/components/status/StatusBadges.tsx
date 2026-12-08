import { AlertTriangle, CalendarCheck2, CalendarClock, CalendarX2, CircleCheck, CircleSlash, PackageMinus } from 'lucide-react';
import { ROLE_LABELS } from '../../auth/permissions';
import { config } from '../../config';
import type { EmployeeRole, UserRole } from '../../types/models';
import { describeDaysUntil, formatNumber } from '../../utils/format';
import { getExpiryStatus, getStockStatus } from '../../utils/inventory';
import { Badge, type BadgeTone } from '../ui/Badge';

/* Every status pairs an icon with a word, so meaning never depends on color alone. */

export function StockBadge({ stock }: { stock: number }) {
  const status = getStockStatus(stock);
  if (status === 'out') {
    return (
      <Badge tone="danger" icon={<CircleSlash aria-hidden />}>
        Out of stock
      </Badge>
    );
  }
  if (status === 'low') {
    return (
      <Badge tone="warning" icon={<PackageMinus aria-hidden />} title={`At or below ${config.lowStockThreshold} units`}>
        Low stock
      </Badge>
    );
  }
  return (
    <Badge tone="success" icon={<CircleCheck aria-hidden />}>
      In stock
    </Badge>
  );
}

export function ExpiryBadge({ expiryDate, withDays = false }: { expiryDate: string; withDays?: boolean }) {
  const { status, days } = getExpiryStatus(expiryDate);
  if (status === 'expired') {
    return (
      <Badge tone="danger" icon={<CalendarX2 aria-hidden />} title={days !== null ? `Expired ${describeDaysUntil(days)}` : undefined}>
        Expired
      </Badge>
    );
  }
  if (status === 'soon') {
    return (
      <Badge tone="warning" icon={<CalendarClock aria-hidden />} title={`Within ${config.nearExpiryDays} days`}>
        {withDays && days !== null ? `Expires ${describeDaysUntil(days)}` : 'Expiring soon'}
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" icon={<CalendarCheck2 aria-hidden />}>
      Valid
    </Badge>
  );
}

/** Stock number with its status word: "8 · Low". */
export function StockLevel({ stock }: { stock: number }) {
  const status = getStockStatus(stock);
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontVariantNumeric: 'tabular-nums' }}>
      {status !== 'ok' && (
        <AlertTriangle
          aria-hidden
          width={14}
          height={14}
          color={status === 'out' ? 'var(--color-danger-mark)' : 'var(--color-warning-mark)'}
        />
      )}
      <span style={{ fontWeight: status === 'ok' ? 400 : 600 }}>{formatNumber(stock)}</span>
    </span>
  );
}

const USER_ROLE_TONES: Record<UserRole, BadgeTone> = {
  ADMIN: 'brand',
  MANAGER: 'brand',
  PHARMACIST: 'info',
  CASHIER: 'neutral',
  CUSTOMER: 'outline',
};

export function UserRoleBadge({ role }: { role: UserRole }) {
  return <Badge tone={USER_ROLE_TONES[role] ?? 'neutral'}>{ROLE_LABELS[role] ?? role}</Badge>;
}

const EMPLOYEE_ROLE_TONES: Record<EmployeeRole, BadgeTone> = {
  Manager: 'brand',
  Pharmacist: 'info',
  Cashier: 'neutral',
};

export function EmployeeRoleBadge({ role }: { role: EmployeeRole }) {
  return <Badge tone={EMPLOYEE_ROLE_TONES[role] ?? 'neutral'}>{role}</Badge>;
}

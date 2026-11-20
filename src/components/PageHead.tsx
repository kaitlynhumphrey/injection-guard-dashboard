import type { ReactNode } from 'react';
import { RANGE_LABELS, type RangeKey } from '../lib/types';

interface Props {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}

export function PageHead({ title, subtitle, actions }: Props) {
  return (
    <div className="page-head">
      <div className="stack stack--tight">
        <h1>{title}</h1>
        {subtitle && <p className="muted-2">{subtitle}</p>}
      </div>
      {actions && <div className="page-head__actions">{actions}</div>}
    </div>
  );
}

export function RangeSelect({ value, onChange }: { value: RangeKey; onChange: (r: RangeKey) => void }) {
  return (
    <label className="select">
      <span>Range</span>
      <select value={value} onChange={(e) => onChange(e.target.value as RangeKey)}>
        {(Object.keys(RANGE_LABELS) as RangeKey[]).map((k) => (
          <option key={k} value={k}>{RANGE_LABELS[k]}</option>
        ))}
      </select>
    </label>
  );
}

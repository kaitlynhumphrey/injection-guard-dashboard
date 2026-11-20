import type { ReactNode } from 'react';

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

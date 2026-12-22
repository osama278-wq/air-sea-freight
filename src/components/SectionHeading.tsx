import type { ReactNode } from 'react';

export function SectionHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div>
      <p className="text-[15px] font-semibold text-[var(--hte-blue)]">{eyebrow}</p>
      <h2 className="mt-0.5 text-[24px] sm:text-[26px] font-medium text-[var(--hte-navy)] leading-tight">
        {title}
      </h2>
      {children && (
        <p className="mt-1 text-xs sm:text-sm text-[var(--hte-muted)] max-w-3xl">{children}</p>
      )}
    </div>
  );
}

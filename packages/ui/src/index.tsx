import { useEffect, useRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'quiet';
  tone?: 'default' | 'danger';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  tone = 'default',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`kimba-button kimba-button-${variant} kimba-button-${tone} ${className}`}
    />
  );
}

export interface ChoiceCardProps {
  title: string;
  description?: string;
  illustration?: string;
  className?: string;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export function ChoiceCard({
  title,
  description,
  illustration,
  className = '',
  selected,
  disabled,
  onSelect,
}: ChoiceCardProps) {
  return (
    <button
      type="button"
      className={`kimba-choice ${className}`}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
    >
      {illustration ? <img src={illustration} alt="" width={160} height={120} /> : null}
      <span className="kimba-choice-title">{title}</span>
      {description ? <span className="kimba-secondary">{description}</span> : null}
    </button>
  );
}

export function ChoiceGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="kimba-choices" role="group" aria-label={label}>
      {children}
    </div>
  );
}

export function ProductHeader({ name, logo }: { name: string; logo?: string }) {
  return (
    <header className="kimba-product-header">
      <span className="kimba-product-name">
        {logo ? <img src={logo} alt="" width={40} height={40} /> : null}
        {name}
      </span>
      <span className="kimba-family">Kimba AI</span>
    </header>
  );
}

export function ProgressSteps({ steps, current }: { steps: readonly string[]; current: number }) {
  return (
    <nav className="kimba-progress" aria-label="Progress">
      <ol>
        {steps.map((label, index) => (
          <li
            key={label}
            aria-current={index === current ? 'step' : undefined}
            data-complete={index < current}
          >
            {label}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Notice({
  children,
  kind = 'info',
}: {
  children: ReactNode;
  kind?: 'info' | 'error' | 'success';
}) {
  return (
    <div
      className={`kimba-notice kimba-notice-${kind}`}
      role={kind === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  illustration,
  children,
}: {
  title: string;
  description: string;
  illustration?: string;
  children?: ReactNode;
}) {
  return (
    <section className="kimba-empty">
      {illustration ? <img src={illustration} alt="" width={220} height={160} /> : null}
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </section>
  );
}

export function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="kimba-disclosure">
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}

/** Unstyled native modal surface; applications retain their own content and actions. */
export function DialogSurface({
  open,
  title,
  children,
  onClose,
  className = '',
  closeOnBackdrop = false,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
  closeOnBackdrop?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!node || !open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (typeof node.showModal === 'function') node.showModal();
    else node.open = true;
    return () => {
      if (typeof node.close === 'function') node.close();
      else node.open = false;
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className={className}
      aria-label={title}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (!closeOnBackdrop || event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose();
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return;
        const controls = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex]',
          ),
        ).filter(
          (control) =>
            control.tabIndex >= 0 &&
            control.getClientRects().length > 0 &&
            (typeof control.checkVisibility !== 'function' ||
              control.checkVisibility({ checkVisibilityCSS: true })) &&
            !control.closest('[hidden],[inert],[aria-hidden="true"]') &&
            getComputedStyle(control).visibility !== 'hidden',
        );
        const first = controls[0],
          last = controls.at(-1);
        if (!first || !last) {
          event.preventDefault();
          event.currentTarget.focus();
        } else if (
          event.shiftKey &&
          (document.activeElement === first || document.activeElement === event.currentTarget)
        ) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
    >
      {children}
    </dialog>
  );
}

export function Dialog({
  open,
  title,
  children,
  onClose,
  closeLabel = 'Close',
  className = '',
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  closeLabel?: string;
  className?: string;
}) {
  return (
    <DialogSurface
      open={open}
      title={title}
      onClose={onClose}
      className={`kimba-dialog ${className}`}
    >
      <header>
        <h2>{title}</h2>
        <Button variant="quiet" onClick={onClose} aria-label={closeLabel}>
          {closeLabel}
        </Button>
      </header>
      {children}
    </DialogSurface>
  );
}

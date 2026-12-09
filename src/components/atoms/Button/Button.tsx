import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { t } from '../../../lib/i18n';
import type { Intent } from '../../../lib/intents';
import { useTheme } from '../../../lib/OmniaThemeProvider';
import styles from './Button.module.css';

export type ButtonIntent = Intent;
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  intent?: ButtonIntent;
  variantSize?: ButtonSize;
  /** Busy state: disabled, with `aria-busy`. Not the native `loading` of `<img>`. */
  pending?: boolean;
  children: ReactNode;
}

const sizeClass: Record<ButtonSize, string> = {
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
};

/** Primary interactive atom. Consumes semantic tokens only; themes/skins reskin it. */
export function Button({
  intent = 'primary',
  variantSize = 'md',
  pending = false,
  disabled = false,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  const { locale } = useTheme();
  const classes = [styles.button, sizeClass[variantSize], className]
    .filter(Boolean)
    .join(' ');

  const isDisabled = disabled || pending;

  return (
    <span className={styles.frame} data-scope="button" data-part="root">
      <button
        type={type}
        className={classes}
        disabled={isDisabled}
        aria-busy={pending || undefined}
        data-scope="button"
        data-part="button"
        data-intent={intent}
        data-size={variantSize}
        data-loading={pending || undefined}
        data-disabled={isDisabled || undefined}
        {...rest}
      >
        {pending ? (
          <>
            <span
              className={styles.spinner}
              aria-hidden="true"
              data-scope="button"
              data-part="spinner"
            />
            <span className={styles.srOnly}>{t('button.loading', locale)}</span>
          </>
        ) : null}
        <span data-scope="button" data-part="label">
          {children}
        </span>
      </button>
    </span>
  );
}

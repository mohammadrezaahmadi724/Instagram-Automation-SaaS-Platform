import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Icon } from '../src/components/icon';

describe('Icon', () => {
  it('uses default size and hides from accessibility tree without label', () => {
    const { container } = render(<Icon name="dashboard" data-testid="ic" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.classList.contains('size-[18px]')).toBe(true);
  });

  it('exposes label for standalone meaning', () => {
    render(<Icon name="settings" label="تنظیمات" />);
    expect(screen.getByRole('img', { name: 'تنظیمات' })).toBeTruthy();
  });

  it('flips in rtl context class', () => {
    const { container } = render(
      <div dir="rtl">
        <Icon name="chevronLeft" flip />
      </div>,
    );
    expect(container.querySelector('.rtl\\:-scale-x-100')).toBeTruthy();
  });
});
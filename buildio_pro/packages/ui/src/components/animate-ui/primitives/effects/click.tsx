'use client';

import {
  AnimatePresence,
  type HTMLMotionProps,
  type SVGMotionProps,
} from 'motion/react';
import * as React from 'react';
import { createPortal } from 'react-dom';

import type { ClickVariant, Item } from '@workspace/ui/components/animate-ui/primitives/effects/click-particles';
import { EffectRenderer } from '@workspace/ui/components/animate-ui/primitives/effects/click-renderer';

type ClickCommonProps = {
  children?: React.ReactNode;
  color?: string;
  size?: number;
  duration?: number;
  scope?: React.RefObject<HTMLElement | null>;
  disabled?: boolean;
};

type RippleClickProps = HTMLMotionProps<'div'> &
  ClickCommonProps & {
    variant: 'ripple';
  };

type SvgClickProps = SVGMotionProps<'svg'> &
  ClickCommonProps & {
    variant?: Exclude<ClickVariant, 'ripple'>;
  };

type ClickProps = RippleClickProps | SvgClickProps;

function Click(props: RippleClickProps): React.ReactElement | null;

function Click(props: SvgClickProps): React.ReactElement | null;

function Click(props: ClickProps): React.ReactElement | null {
  const {
    children,
    variant = 'ring',
    color = 'currentColor',
    size = 100,
    duration = 400,
    scope,
    disabled = false,
  } = props as ClickProps;
  const [items, setItems] = React.useState<Item[]>([]);
  const [mounted, setMounted] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (disabled) return;
    const target = scope?.current ?? document;
    const isDoc = target instanceof Document;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const el: any = isDoc ? document : target;
    if (!el) return;
    const ignoredPointers = new Set<number>();
    function ignoresEffect(event: PointerEvent) {
      return event
        .composedPath()
        .some(
          (node) =>
            node instanceof Element &&
            node.hasAttribute('data-click-effect-ignore'),
        );
    }
    function onPointerDown(event: PointerEvent) {
      if (ignoresEffect(event)) ignoredPointers.add(event.pointerId);
      else ignoredPointers.delete(event.pointerId);
    }
    function onPointerCancel(event: PointerEvent) {
      ignoredPointers.delete(event.pointerId);
    }
    function onPointerUp(e: PointerEvent) {
      if (ignoredPointers.delete(e.pointerId) || ignoresEffect(e)) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (!isDoc) {
        const rect = (el as HTMLElement).getBoundingClientRect();
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        ) {
          return;
        }
      }
      const x = e.clientX;
      const y = e.clientY;
      const id = crypto.randomUUID();
      const item: Item = {
        id,
        x,
        y,
        variant,
        color,
        size,
        duration,
      };
      setItems((prev) => [...prev, item]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((it) => it.id !== id));
      }, duration + 300);
    }
    el.addEventListener('pointerdown', onPointerDown, { passive: true });
    el.addEventListener('pointercancel', onPointerCancel, { passive: true });
    el.addEventListener('pointerup', onPointerUp, { passive: true });
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointercancel', onPointerCancel);
      el.removeEventListener('pointerup', onPointerUp);
    };
  }, [scope, variant, color, size, duration, disabled]);

  const portal = mounted ? document.body : null;

  return (
    <>
      {children}
      {portal &&
        createPortal(
          <div
            ref={containerRef}
            style={{
              position: 'fixed',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 9999999999,
            }}
          >
            <AnimatePresence initial={false}>
              {items.map((it) => (
                <EffectRenderer key={it.id} item={it} />
              ))}
            </AnimatePresence>
          </div>,
          portal,
        )}
    </>
  );
}

export { Click, type ClickProps, type ClickVariant };

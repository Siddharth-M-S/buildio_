'use client';

import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import {
  type MenuActiveValueContextType,
  type MenuProps,
  type MenuContextType,
  MenuActiveValueProvider,
  useMenuActiveValue,
  MenuProvider,
  useMenu,
} from '@workspace/ui/components/animate-ui/primitives/base/menu-context';
import { useControlledState } from '@workspace/ui/hooks/use-controlled-state';
import { useDataState } from '@workspace/ui/hooks/use-data-state';
import { AnimatePresence, motion, type HTMLMotionProps } from 'motion/react';
import * as React from 'react';

import {
  Highlight,
  HighlightItem,
  type HighlightItemProps,
  type HighlightProps,
} from '@workspace/ui/components/animate-ui/primitives/effects/highlight';

function Menu(props: MenuProps) {
  const [isOpen, setIsOpen] = useControlledState({
    value: props?.open,
    defaultValue: props?.defaultOpen,
    onChange: props?.onOpenChange,
  });
  const [highlightedValue, setHighlightedValue] = React.useState<string | null>(
    null,
  );

  return (
    <MenuActiveValueProvider value={{ highlightedValue, setHighlightedValue }}>
      <MenuProvider value={{ isOpen, setIsOpen }}>
        <MenuPrimitive.Root
          data-slot="menu"
          {...props}
          onOpenChange={setIsOpen}
        />
      </MenuProvider>
    </MenuActiveValueProvider>
  );
}

type MenuTriggerProps = React.ComponentProps<typeof MenuPrimitive.Trigger>;

function MenuTrigger(props: MenuTriggerProps) {
  return <MenuPrimitive.Trigger data-slot="menu-trigger" {...props} />;
}

type MenuPortalProps = Omit<
  React.ComponentProps<typeof MenuPrimitive.Portal>,
  'keepMounted'
>;

function MenuPortal(props: MenuPortalProps) {
  const { isOpen } = useMenu();

  return (
    <AnimatePresence>
      {isOpen && (
        <MenuPrimitive.Portal keepMounted data-slot="menu-portal" {...props} />
      )}
    </AnimatePresence>
  );
}

type MenuGroupProps = React.ComponentProps<typeof MenuPrimitive.Group>;

function MenuGroup(props: MenuGroupProps) {
  return <MenuPrimitive.Group data-slot="menu-group" {...props} />;
}

type MenuGroupLabelProps = React.ComponentProps<
  typeof MenuPrimitive.GroupLabel
>;

function MenuGroupLabel(props: MenuGroupLabelProps) {
  return <MenuPrimitive.GroupLabel data-slot="menu-group-label" {...props} />;
}

type MenuSubmenuProps = React.ComponentProps<typeof MenuPrimitive.SubmenuRoot>;

function MenuSubmenu(props: MenuSubmenuProps) {
  const [isOpen, setIsOpen] = useControlledState({
    value: props?.open,
    defaultValue: props?.defaultOpen,
    onChange: props?.onOpenChange,
  });

  return (
    <MenuProvider value={{ isOpen, setIsOpen }}>
      <MenuPrimitive.SubmenuRoot
        data-slot="menu-submenu"
        {...props}
        onOpenChange={setIsOpen}
      />
    </MenuProvider>
  );
}

type MenuSubmenuTriggerProps = Omit<
  React.ComponentProps<typeof MenuPrimitive.SubmenuTrigger>,
  'render'
> &
  HTMLMotionProps<'div'> & {
    disabled?: boolean;
  };

function MenuSubmenuTrigger({
  label,
  id,
  nativeButton,
  ...props
}: MenuSubmenuTriggerProps) {
  const { setHighlightedValue } = useMenuActiveValue();
  const [, highlightedRef] = useDataState<HTMLDivElement>(
    'highlighted',
    undefined,
    (value) => {
      if (value === true) {
        const el = highlightedRef.current;
        const v = el?.dataset.value || el?.id || null;
        if (v) setHighlightedValue(v);
      }
    },
  );

  return (
    <MenuPrimitive.SubmenuTrigger
      ref={highlightedRef}
      label={label}
      id={id}
      nativeButton={nativeButton}
      data-slot="menu-submenu-trigger"
      {...props}
    />
  );
}

type MenuHighlightProps = Omit<
  HighlightProps,
  'controlledItems' | 'enabled' | 'hover'
> & {
  animateOnHover?: boolean;
};

function MenuHighlight({
  transition = { type: 'spring', stiffness: 350, damping: 35 },
  ...props
}: MenuHighlightProps) {
  const { highlightedValue } = useMenuActiveValue();

  return (
    <Highlight
      data-slot="menu-highlight"
      click={false}
      controlledItems
      transition={transition}
      value={highlightedValue}
      {...props}
    />
  );
}

type MenuHighlightItemProps = HighlightItemProps;

function MenuHighlightItem(props: MenuHighlightItemProps) {
  return <HighlightItem data-slot="menu-highlight-item" {...props} />;
}

type MenuPositionerProps = React.ComponentProps<
  typeof MenuPrimitive.Positioner
>;

function MenuPositioner(props: MenuPositionerProps) {
  return <MenuPrimitive.Positioner data-slot="menu-positioner" {...props} />;
}

type MenuPopupProps = Omit<
  React.ComponentProps<typeof MenuPrimitive.Popup>,
  'render'
> &
  HTMLMotionProps<'div'>;

function MenuPopup({
  finalFocus,
  id,
  transition = { duration: 0.2 },
  style,
  ...props
}: MenuPopupProps) {
  return (
    <MenuPrimitive.Popup
      finalFocus={finalFocus}
      id={id}
      render={
        <motion.div
          key="menu-popup"
          data-slot="menu-popup"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={transition}
          style={{ willChange: 'opacity, transform', ...style }}
          {...props}
        />
      }
    />
  );
}

export {
  Menu,
  MenuTrigger,
  MenuPortal,
  MenuPositioner,
  MenuPopup,
  MenuGroup,
  MenuGroupLabel,
  MenuHighlight,
  MenuHighlightItem,
  MenuSubmenu,
  MenuSubmenuTrigger,
  useMenuActiveValue,
  useMenu,
  type MenuProps,
  type MenuTriggerProps,
  type MenuPortalProps,
  type MenuPositionerProps,
  type MenuPopupProps,
  type MenuGroupProps,
  type MenuGroupLabelProps,
  type MenuHighlightProps,
  type MenuHighlightItemProps,
  type MenuSubmenuProps,
  type MenuSubmenuTriggerProps,
  type MenuActiveValueContextType,
  type MenuContextType,
};

export * from '@workspace/ui/components/animate-ui/primitives/base/menu-items';

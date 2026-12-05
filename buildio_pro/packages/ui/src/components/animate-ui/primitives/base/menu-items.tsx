import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { useMenuActiveValue } from '@workspace/ui/components/animate-ui/primitives/base/menu-context';
import { useDataState } from '@workspace/ui/hooks/use-data-state';
import { motion, type HTMLMotionProps } from 'motion/react';
import * as React from 'react';

type MenuItemProps = Omit<
  React.ComponentProps<typeof MenuPrimitive.Item>,
  'render'
> &
  HTMLMotionProps<'div'>;

function MenuItem({
  disabled,
  label,
  closeOnClick,
  nativeButton,
  id,
  ...props
}: MenuItemProps) {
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
    <MenuPrimitive.Item
      ref={highlightedRef}
      label={label}
      closeOnClick={closeOnClick}
      nativeButton={nativeButton}
      disabled={disabled}
      id={id}
      data-slot="menu-item"
      {...props}
    />
  );
}

type MenuCheckboxItemProps = Omit<
  React.ComponentProps<typeof MenuPrimitive.CheckboxItem>,
  'render'
>;

function MenuCheckboxItem({
  label,
  defaultChecked,
  checked,
  onCheckedChange,
  disabled,
  closeOnClick,
  nativeButton,
  id,
  ...props
}: MenuCheckboxItemProps) {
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
    <MenuPrimitive.CheckboxItem
      ref={highlightedRef}
      label={label}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      closeOnClick={closeOnClick}
      nativeButton={nativeButton}
      id={id}
      data-slot="menu-checkbox-item"
      {...props}
    />
  );
}

type MenuCheckboxItemIndicatorProps = Omit<
  React.ComponentProps<typeof MenuPrimitive.CheckboxItemIndicator>,
  'render'
> &
  HTMLMotionProps<'div'>;

function MenuCheckboxItemIndicator({
  keepMounted,
  ...props
}: MenuCheckboxItemIndicatorProps) {
  return (
    <MenuPrimitive.CheckboxItemIndicator
      data-slot="menu-checkbox-item-indicator"
      keepMounted={keepMounted}
      render={
        <motion.div data-slot="menu-checkbox-item-indicator" {...props} />
      }
    />
  );
}

type MenuRadioGroupProps = React.ComponentProps<
  typeof MenuPrimitive.RadioGroup
>;

function MenuRadioGroup(props: MenuRadioGroupProps) {
  return <MenuPrimitive.RadioGroup data-slot="menu-radio-group" {...props} />;
}

type MenuRadioItemProps = Omit<
  React.ComponentProps<typeof MenuPrimitive.RadioItem>,
  'render'
>;

function MenuRadioItem({
  value,
  disabled,
  label,
  closeOnClick,
  nativeButton,
  id,
  ...props
}: MenuRadioItemProps) {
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
    <MenuPrimitive.RadioItem
      ref={highlightedRef}
      value={value}
      disabled={disabled}
      label={label}
      closeOnClick={closeOnClick}
      nativeButton={nativeButton}
      id={id}
      data-slot="menu-radio-item"
      {...props}
    />
  );
}

type MenuRadioItemIndicatorProps = Omit<
  React.ComponentProps<typeof MenuPrimitive.RadioItemIndicator>,
  'render'
> &
  HTMLMotionProps<'div'>;

function MenuRadioItemIndicator({
  keepMounted,
  ...props
}: MenuRadioItemIndicatorProps) {
  return (
    <MenuPrimitive.RadioItemIndicator
      data-slot="menu-radio-item-indicator"
      keepMounted={keepMounted}
      render={<motion.div data-slot="menu-radio-item-indicator" {...props} />}
    />
  );
}

type MenuShortcutProps = React.ComponentProps<'span'>;

function MenuShortcut(props: MenuShortcutProps) {
  return <span data-slot="menu-shortcut" {...props} />;
}

type MenuArrowProps = React.ComponentProps<typeof MenuPrimitive.Arrow>;

function MenuArrow(props: MenuArrowProps) {
  return <MenuPrimitive.Arrow data-slot="menu-arrow" {...props} />;
}

type MenuSeparatorProps = React.ComponentProps<typeof MenuPrimitive.Separator>;

function MenuSeparator(props: MenuSeparatorProps) {
  return <MenuPrimitive.Separator data-slot="menu-separator" {...props} />;
}

export {
  type MenuItemProps,
  MenuItem,
  type MenuCheckboxItemProps,
  MenuCheckboxItem,
  type MenuCheckboxItemIndicatorProps,
  MenuCheckboxItemIndicator,
  type MenuRadioGroupProps,
  MenuRadioGroup,
  type MenuRadioItemProps,
  MenuRadioItem,
  type MenuRadioItemIndicatorProps,
  MenuRadioItemIndicator,
  type MenuShortcutProps,
  MenuShortcut,
  type MenuArrowProps,
  MenuArrow,
  type MenuSeparatorProps,
  MenuSeparator,
};

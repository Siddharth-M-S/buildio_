import type { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { getStrictContext } from '@workspace/ui/lib/get-strict-context';
import type * as React from 'react';

type MenuProps = React.ComponentProps<typeof MenuPrimitive.Root>;

type MenuActiveValueContextType = {
  highlightedValue: string | null;
  setHighlightedValue: (value: string | null) => void;
};

type MenuContextType = {
  isOpen: boolean;
  setIsOpen: MenuProps['onOpenChange'];
};

const [MenuActiveValueProvider, useMenuActiveValue] =
  getStrictContext<MenuActiveValueContextType>('MenuActiveValueContext');

const [MenuProvider, useMenu] =
  getStrictContext<MenuContextType>('MenuContext');

export {
  type MenuProps,
  type MenuActiveValueContextType,
  type MenuContextType,
  MenuActiveValueProvider,
  useMenuActiveValue,
  MenuProvider,
  useMenu,
};

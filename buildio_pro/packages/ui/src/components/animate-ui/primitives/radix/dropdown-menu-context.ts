import { getStrictContext } from '@workspace/ui/lib/get-strict-context';

type DropdownMenuContextType = {
  isOpen: boolean;
  setIsOpen: (o: boolean) => void;
  highlightedValue: string | null;
  setHighlightedValue: (value: string | null) => void;
};

type DropdownMenuSubContextType = {
  isOpen: boolean;
  setIsOpen: (o: boolean) => void;
};

const [DropdownMenuProvider, useDropdownMenu] =
  getStrictContext<DropdownMenuContextType>('DropdownMenuContext');

const [DropdownMenuSubProvider, useDropdownMenuSub] =
  getStrictContext<DropdownMenuSubContextType>('DropdownMenuSubContext');

export {
  type DropdownMenuContextType,
  type DropdownMenuSubContextType,
  DropdownMenuProvider,
  useDropdownMenu,
  DropdownMenuSubProvider,
  useDropdownMenuSub,
};

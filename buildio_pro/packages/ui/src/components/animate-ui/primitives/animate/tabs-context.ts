import { getStrictContext } from '@workspace/ui/lib/get-strict-context';

type TabsContextType = {
  activeValue: string;
  handleValueChange: (value: string) => void;
  registerTrigger: (value: string, node: HTMLElement | null) => void;
};

const [TabsProvider, useTabs] =
  getStrictContext<TabsContextType>('TabsContext');

export { type TabsContextType, TabsProvider, useTabs };

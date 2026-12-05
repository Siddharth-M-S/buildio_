'use client';

import {
  TabGroup as TabGroupPrimitive,
  TabList as TabListPrimitive,
  Tab as TabPrimitive,
  TabPanels as TabPanelsPrimitive,
  TabPanel as TabPanelPrimitive,
  type TabGroupProps as TabGroupPrimitiveProps,
  type TabListProps as TabListPrimitiveProps,
  type TabProps as TabPrimitiveProps,
  type TabPanelsProps as TabPanelsPrimitiveProps,
  type TabPanelProps as TabPanelPrimitiveProps,
} from '@headlessui/react';
import type { PolymorphicProps } from '@workspace/ui/components/animate-ui/primitives/headless/polymorphic-props';
import { getStrictContext } from '@workspace/ui/lib/get-strict-context';
import { motion, type Transition } from 'motion/react';
import * as React from 'react';

import { AutoHeight } from '@workspace/ui/components/animate-ui/primitives/effects/auto-height';
import {
  Highlight,
  HighlightItem,
  HighlightItemProps,
  HighlightProps,
} from '@workspace/ui/components/animate-ui/primitives/effects/highlight';

const TabButton = TabPrimitive as React.ComponentType<
  PolymorphicProps<TabPrimitiveProps<'button'>> & { index: number }
>;
const AnimatedTabPanel = TabPanelPrimitive as React.ComponentType<
  PolymorphicProps<Omit<TabPanelPrimitiveProps<typeof motion.div>, 'transition'>> & {
    transition?: Transition;
  }
>;
const AnimatedTabPanels = TabPanelsPrimitive as React.ComponentType<
  PolymorphicProps<TabPanelsPrimitiveProps<typeof motion.div>>
>;

type TabsContextType = {
  selectedIndex: number;
};

const [TabsProvider, useTabs] =
  getStrictContext<TabsContextType>('TabsContext');

type TabGroupProps<TTag extends React.ElementType = 'div'> =
  TabGroupPrimitiveProps<TTag> & {
    as?: TTag;
    className?: string;
  };

function TabGroup<TTag extends React.ElementType = 'div'>({
  children,
  ...props
}: TabGroupProps<TTag>) {
  return (
    <TabGroupPrimitive data-slot="tab-group" {...props}>
      {(bag) => (
        <TabsProvider value={{ selectedIndex: bag.selectedIndex }}>
          {typeof children === 'function' ? children(bag) : children}
        </TabsProvider>
      )}
    </TabGroupPrimitive>
  );
}

type TabListProps<TTag extends React.ElementType = 'div'> =
  TabListPrimitiveProps<TTag> & {
    as?: TTag;
    className?: string;
  };

function TabList<TTag extends React.ElementType = 'div'>(
  props: TabListProps<TTag>,
) {
  return <TabListPrimitive data-slot="tab-list" {...props} />;
}

type TabHighlightProps = Omit<HighlightProps, 'controlledItems' | 'value'>;

function TabHighlight({
  transition = { type: 'spring', stiffness: 200, damping: 25 },
  ...props
}: TabHighlightProps) {
  const { selectedIndex } = useTabs();

  return (
    <Highlight
      data-slot="tab-highlight"
      controlledItems
      value={selectedIndex.toString()}
      transition={transition}
      {...props}
    />
  );
}

type TabProps<TTag extends React.ElementType = 'button'> = Omit<
  TabPrimitiveProps<TTag>,
  'children'
> &
  Required<Pick<TabPrimitiveProps<TTag>, 'children'>> & {
    index: number;
    as?: TTag;
    className?: string;
  };

function Tab<TTag extends React.ElementType = 'button'>(props: TabProps<TTag>) {
  const { index, as = 'button', ...rest } = props as PolymorphicProps<TabProps>;

  return (
    <TabButton
      data-slot="tab"
      as={as}
      index={index}
      {...rest}
    />
  );
}

type TabHighlightItemProps = HighlightItemProps & {
  index: number;
};

function TabHighlightItem({ index, ...props }: TabHighlightItemProps) {
  return (
    <HighlightItem
      data-slot="tab-highlight-item"
      value={index.toString()}
      {...props}
    />
  );
}

type TabPanelProps<TTag extends React.ElementType = typeof motion.div> = Omit<
  TabPanelPrimitiveProps<TTag>,
  'transition'
> & {
  children: React.ReactNode;
  className?: string;
  as?: TTag;
  transition?: Transition;
};

function TabPanel<TTag extends React.ElementType = typeof motion.div>(
  props: TabPanelProps<TTag>,
) {
  const {
    as = motion.div,
    transition = { duration: 0.5, ease: 'easeInOut' },
    ...rest
  } = props as PolymorphicProps<TabPanelProps>;

  return (
    <AnimatedTabPanel
      data-slot="tab-panel"
      layout
      initial={{ opacity: 0, filter: 'blur(4px)' }}
      animate={{ opacity: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, filter: 'blur(4px)' }}
      transition={transition}
      as={as}
      {...rest}
    />
  );
}

type TabPanelsAutoProps<TTag extends React.ElementType = typeof AutoHeight> =
  Omit<TabPanelsPrimitiveProps<TTag>, 'transition' | 'as'> & {
    mode?: 'auto-height';
    className?: string;
    transition?: Transition;
  };

type TabPanelsLayoutProps<TTag extends React.ElementType = typeof motion.div> =
  Omit<TabPanelsPrimitiveProps<TTag>, 'transition'> & {
    mode: 'layout';
    className?: string;
    style?: React.ComponentProps<typeof motion.div>['style'];
    transition?: Transition;
  };

type TabPanelsProps<TTag extends React.ElementType> =
  | TabPanelsAutoProps<TTag>
  | TabPanelsLayoutProps<TTag>;

const defaultTransition: Transition = {
  type: 'spring',
  stiffness: 200,
  damping: 25,
};

function TabPanels<TTag extends React.ElementType>(
  props: TabPanelsProps<TTag>,
) {
  const { selectedIndex } = useTabs();

  if (!('mode' in props) || props.mode === 'auto-height') {
    const { transition = defaultTransition, ...rest } = props;

    return (
      <TabPanelsPrimitive
        data-slot="tab-panels"
        deps={[selectedIndex]}
        transition={transition}
        as={AutoHeight}
        {...rest}
      />
    );
  }

  if ('mode' in props && props.mode === 'layout') {
    const {
      transition = defaultTransition,
      as = motion.div,
      style,
      ...rest
    } = props as PolymorphicProps<TabPanelsLayoutProps>;

    return (
      <AnimatedTabPanels
        data-slot="tab-panels"
        layout="size"
        layoutDependency={selectedIndex.toString()}
        style={{ overflow: 'hidden', ...style }}
        transition={{ layout: transition }}
        as={as}
        {...rest}
      />
    );
  }

  return <React.Fragment />;
}

export {
  TabGroup,
  TabList,
  TabHighlight,
  TabHighlightItem,
  Tab,
  TabPanel,
  TabPanels,
  type TabGroupProps,
  type TabListProps,
  type TabHighlightProps,
  type TabHighlightItemProps,
  type TabProps,
  type TabPanelProps,
  type TabPanelsProps,
};

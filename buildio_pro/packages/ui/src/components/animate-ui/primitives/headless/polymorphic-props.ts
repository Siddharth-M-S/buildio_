import type { JSX, JSXElementConstructor } from 'react';

/** Widen the rendered tag without expanding the props of every intrinsic element. */
export type PolymorphicProps<Props> = Omit<Props, 'as'> & {
  as?: keyof JSX.IntrinsicElements | JSXElementConstructor<never>;
};

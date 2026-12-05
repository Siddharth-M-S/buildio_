'use client';

import { animations } from '@workspace/ui/components/animate-ui/icons/link-2-variants';
import { motion } from 'motion/react';

import {
  getVariants,
  useAnimateIconContext,
  IconWrapper,
  type IconProps,
} from '@workspace/ui/components/animate-ui/icons/icon';

type Link2Props = IconProps<keyof typeof animations>;

function IconComponent({ size, ...props }: Link2Props) {
  const { controls } = useAnimateIconContext();
  const variants = getVariants(animations);

  return (
    <motion.svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {/* Left arc */}
      <motion.path
        d="M9 17H7A5 5 0 0 1 7 7h2"
        variants={variants.left}
        initial="initial"
        animate={controls}
      />
      {/* Right arc */}
      <motion.path
        d="M15 7h2a5 5 0 1 1 0 10h-2"
        variants={variants.right}
        initial="initial"
        animate={controls}
      />
      {/* Middle line */}
      <motion.line
        x1={8}
        y1={12}
        x2={16}
        y2={12}
        style={{ transformOrigin: '12px 12px' }}
        variants={variants.middle}
        initial="initial"
        animate={controls}
      />
      {/* Explosion lines (shown in unlink) - rotated around center to avoid overlap */}
      <motion.g style={{ rotate: 45, transformOrigin: '12px 12px' }}>
        <motion.line
          x1={8}
          y1={2}
          x2={8}
          y2={5}
          style={{ transformOrigin: '8px 3.5px' }}
          variants={variants.burstTop}
          initial="initial"
          animate={controls}
        />
        <motion.line
          x1={2}
          y1={8}
          x2={5}
          y2={8}
          style={{ transformOrigin: '3.5px 8px' }}
          variants={variants.burstLeft}
          initial="initial"
          animate={controls}
        />
        <motion.line
          x1={16}
          y1={19}
          x2={16}
          y2={22}
          style={{ transformOrigin: '16px 20.5px' }}
          variants={variants.burstBottom}
          initial="initial"
          animate={controls}
        />
        <motion.line
          x1={19}
          y1={16}
          x2={22}
          y2={16}
          style={{ transformOrigin: '20.5px 16px' }}
          variants={variants.burstRight}
          initial="initial"
          animate={controls}
        />
      </motion.g>
    </motion.svg>
  );
}

function Link2(props: Link2Props) {
  return <IconWrapper icon={IconComponent} {...props} />;
}

export {
  animations,
  Link2,
  Link2 as Link2Icon,
  type Link2Props,
  type Link2Props as Link2IconProps,
};

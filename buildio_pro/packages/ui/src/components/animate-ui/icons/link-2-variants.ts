import { type Variants } from 'motion/react';

const spring = { type: 'spring', damping: 20, stiffness: 200 } as const;

const animations = {
  // Little "clink" at the joint
  default: {
    left: {
      initial: { rotate: 0, transformOrigin: '9px 12px' },
      animate: {
        rotate: [0, 10, 0],
        transformOrigin: '9px 12px',
        transition: { duration: 0.4, ease: 'easeInOut' },
      },
    },
    right: {
      initial: { rotate: 0, transformOrigin: '15px 12px' },
      animate: {
        rotate: [0, -6, 0],
        transformOrigin: '15px 12px',
        transition: { duration: 0.4, ease: 'easeInOut' },
      },
    },
    middle: {
      initial: { rotate: 0 },
      animate: {
        rotate: [0, 12, 0],
        transition: { duration: 0.4, ease: 'easeInOut' },
      },
    },
    burstTop: {
      initial: { opacity: 0 },
      animate: { opacity: 0 },
    },
    burstLeft: {
      initial: { opacity: 0 },
      animate: { opacity: 0 },
    },
    burstBottom: {
      initial: { opacity: 0 },
      animate: { opacity: 0 },
    },
    burstRight: {
      initial: { opacity: 0 },
      animate: { opacity: 0 },
    },
  } satisfies Record<string, Variants>,

  // Pull apart: arcs move outward, line shrinks away
  unlink: {
    left: {
      initial: { x: 0 },
      animate: { x: -1, transition: spring },
    },
    right: {
      initial: { x: 0 },
      animate: { x: 1, transition: spring },
    },
    middle: {
      initial: { opacity: 1, scale: 1 },
      animate: {
        opacity: 0,
        scale: 0,
        transition: { ...spring, delay: 0.1 },
      },
    },
    burstTop: {
      initial: { opacity: 0, scale: 0 },
      animate: {
        opacity: [0, 1, 0],
        scale: [0, 1, 0],
        transition: { duration: 0.4, ease: 'easeInOut', delay: 0.2 },
      },
    },
    burstLeft: {
      initial: { opacity: 0, scale: 0 },
      animate: {
        opacity: [0, 1, 0],
        scale: [0, 1, 0],
        transition: { duration: 0.4, ease: 'easeInOut', delay: 0.2 },
      },
    },
    burstBottom: {
      initial: { opacity: 0, scale: 0 },
      animate: {
        opacity: [0, 1, 0],
        scale: [0, 1, 0],
        transition: { duration: 0.4, ease: 'easeInOut', delay: 0.2 },
      },
    },
    burstRight: {
      initial: { opacity: 0, scale: 0 },
      animate: {
        opacity: [0, 1, 0],
        scale: [0, 1, 0],
        transition: { duration: 0.4, ease: 'easeInOut', delay: 0.2 },
      },
    },
  } satisfies Record<string, Variants>,

  // Pull apart: arcs move outward, line shrinks away
  'unlink-loop': {
    left: {
      initial: { x: 0 },
      animate: {
        x: [-1, 0, -1],
        transition: { duration: 0.6, ease: 'easeInOut' },
      },
    },
    right: {
      initial: { x: 0 },
      animate: {
        x: [1, 0, 1],
        transition: { duration: 0.6, ease: 'easeInOut' },
      },
    },
    middle: {
      initial: { opacity: 1, scale: 1 },
      animate: {
        opacity: [1, 0, 1],
        scale: [1, 0, 1],
        transition: { duration: 0.6, ease: 'easeInOut', delay: 0.1 },
      },
    },
    burstTop: {
      initial: { opacity: 0, scale: 0 },
      animate: {
        opacity: [0, 1, 0, 0],
        scale: [0, 1, 0, 0],
        transition: { duration: 0.6, ease: 'easeInOut', delay: 0.2 },
      },
    },
    burstLeft: {
      initial: { opacity: 0, scale: 0 },
      animate: {
        opacity: [0, 1, 0, 0],
        scale: [0, 1, 0, 0],
        transition: { duration: 0.6, ease: 'easeInOut', delay: 0.2 },
      },
    },
    burstBottom: {
      initial: { opacity: 0, scale: 0 },
      animate: {
        opacity: [0, 1, 0, 0],
        scale: [0, 1, 0, 0],
        transition: { duration: 0.6, ease: 'easeInOut', delay: 0.2 },
      },
    },
    burstRight: {
      initial: { opacity: 0, scale: 0 },
      animate: {
        opacity: [0, 1, 0, 0],
        scale: [0, 1, 0, 0],
        transition: { duration: 0.6, ease: 'easeInOut', delay: 0.2 },
      },
    },
  } satisfies Record<string, Variants>,

  // Emphasize link: arcs nudge toward center, line pulses slightly
  link: {
    left: {
      initial: { x: 0 },
      animate: {
        x: [0, 1.5, 0],
        transition: { duration: 0.4, ease: 'easeInOut' },
      },
    },
    right: {
      initial: { x: 0 },
      animate: {
        x: [0, -1.5, 0],
        transition: { duration: 0.4, ease: 'easeInOut' },
      },
    },
    burstTop: {
      initial: { opacity: 0 },
      animate: { opacity: 0 },
    },
    burstLeft: {
      initial: { opacity: 0 },
      animate: { opacity: 0 },
    },
    burstBottom: {
      initial: { opacity: 0 },
      animate: { opacity: 0 },
    },
    burstRight: {
      initial: { opacity: 0 },
      animate: { opacity: 0 },
    },
  } satisfies Record<string, Variants>,
} as const;

export { animations };

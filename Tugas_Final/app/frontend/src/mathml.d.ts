import 'react';

type MathProps = import('react').HTMLAttributes<Element> & { display?: 'block' | 'inline' };

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements extends Record<'math' | 'mfrac' | 'mi' | 'mo' | 'mrow' | 'msub' | 'mtext', MathProps> {}
  }
}

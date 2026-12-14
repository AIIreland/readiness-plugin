import { background } from './background';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { AssessmentApp } from './assessment';
import { createBridge } from './bridge';
import '@kimba-ai/ui/styles.css';
import '../../shared/design-tokens.css';
import './style.css';

export function mount(element: HTMLElement): Root {
  const root = createRoot(element);
  const bridge = createBridge();
  root.render(<AssessmentApp bridge={bridge} />);
  return {
    render: (children) => {
      root.render(children);
    },
    unmount: () => {
      root.unmount();
      background(bridge.dispose?.(), () => undefined);
    },
  };
}
const element = document.getElementById('root');
if (element) mount(element);

import { createRoot } from 'react-dom/client';
import { AssessmentApp } from './assessment';
import { createBridge } from './bridge';
import '../../shared/design-tokens.css';
import './style.css';

export function mount(element: HTMLElement) {
  const root = createRoot(element);
  root.render(<AssessmentApp bridge={createBridge()} />);
  return root;
}
const element = document.getElementById('root');
if (element) mount(element);

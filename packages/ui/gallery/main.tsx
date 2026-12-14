import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Button,
  ChoiceCard,
  ChoiceGroup,
  Dialog,
  Disclosure,
  EmptyState,
  Notice,
  ProductHeader,
  ProgressSteps,
} from '../src/index';
import '../styles.css';

function Gallery() {
  const [audience, setAudience] = useState('Europe');
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [open, setOpen] = useState(false);
  const [nested, setNested] = useState(false);
  return (
    <main className="kimba-shell" style={{ maxWidth: 880, margin: 'auto', padding: 24 }}>
      <ProductHeader name="Kimba component library" />
      <Button
        variant="secondary"
        onClick={() => {
          document.documentElement.dataset.kimbaTheme = dark ? 'light' : 'dark';
          setDark(!dark);
        }}
      >
        {dark ? 'Use light theme' : 'Use dark theme'}
      </Button>
      <h1>Welcoming, clear, and consistent.</h1>
      <p>Shared controls for AI Ireland, TRT Coach, Leaving Cert Maths, and Go Live.</p>
      <ProgressSteps steps={['Audience', 'Availability', 'Review']} current={0} />
      <h2>Where are your customers?</h2>
      <ChoiceGroup label="Audience">
        {['Europe', 'Americas', 'Global'].map((region) => (
          <ChoiceCard
            key={region}
            title={region}
            selected={audience === region}
            onSelect={() => setAudience(region)}
            description={`Serve customers in ${region === 'Global' ? 'many regions' : region}.`}
          />
        ))}
      </ChoiceGroup>
      <p>
        <Button onClick={() => setOpen(true)}>Review choice</Button>
      </p>
      <Notice>Your current audience: {audience}</Notice>
      <Disclosure title="How this choice works">
        <p>The product owns its data and behaviour. Shared controls only present your choices.</p>
      </Disclosure>
      <EmptyState
        title="Ready when you are"
        description="Useful empty states keep the next step clear."
      >
        <Button disabled>Unavailable action</Button>
      </EmptyState>
      <Dialog open={open} title="Review your choice" onClose={() => setOpen(false)}>
        <p>Audience: {audience}</p>
        <div hidden>
          <Button>Hidden first control</Button>
        </div>
        <Button onClick={() => setNested(true)}>Inspect details</Button>
        <Button onClick={() => setOpen(false)}>Keep choice</Button>
        <details>
          <summary>Optional controls</summary>
          <Button>Hidden last control</Button>
        </details>
      </Dialog>
      <Dialog open={nested} title="Choice details" onClose={() => setNested(false)}>
        <p>Nested dialog content.</p>
      </Dialog>
    </main>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing gallery root');
createRoot(root).render(<Gallery />);

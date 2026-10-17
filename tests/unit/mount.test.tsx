// @vitest-environment jsdom
import { act, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
it('mounts the standalone component with and without an automatic root', async () => {
  const bridgeModule = await import('../../apps/ui/src/bridge');
  const original = bridgeModule.createBridge;
  vi.spyOn(bridgeModule, 'createBridge').mockImplementation(() => ({
    ...original(),
    dispose: vi.fn().mockRejectedValue(new Error('Host already closed')),
  }));
  const { mount } = await import('../../apps/ui/src/index');
  const element = document.createElement('div');
  document.body.append(element);
  let root: ReturnType<typeof mount> | undefined;
  act(() => {
    root = mount(element);
  });
  expect(
    screen.getByRole('heading', { name: 'Where would you like to start?' }),
  ).toBeInTheDocument();
  act(() => {
    root?.render('Replacement view');
  });
  expect(element.textContent).toBe('Replacement view');
  act(() => {
    root?.unmount();
  });
  element.remove();
  vi.resetModules();
  const automatic = document.createElement('div');
  automatic.id = 'root';
  document.body.append(automatic);
  await act(async () => {
    await import('../../apps/ui/src/index');
  });
  expect(automatic.textContent).toContain('Where would you like to start?');
  automatic.remove();
});

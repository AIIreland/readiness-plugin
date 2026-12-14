const paths = {
  privacy: 'M12 3 4 6v6c0 4 8 9 8 9s8-5 8-9V6Z',
  skip: 'm4 5 10 7L4 19ZM19 5v14',
  back: 'm12 5-7 7 7 7M5 12h14',
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  edit: 'm15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15Z',
  chevron: 'm9 5 7 7-7 7',
  check: 'm5 12 4 4L19 6',
  collapse: 'M9 3v6H3m18 6h-6v6M9 9 3 3m12 12 6 6',
  help: 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4m.1 3h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
};

export function UiIcon({ name }: { name: keyof typeof paths }): React.JSX.Element {
  return (
    <svg className="ui-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}

export function GhostButton({
  icon,
  label,
  disabled,
  onClick,
}: {
  icon: keyof typeof paths;
  label: string;
  disabled: boolean;
  onClick: () => void;
}): React.JSX.Element {
  return (
    <button
      className="ghost-icon"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <UiIcon name={icon} />
    </button>
  );
}

import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import { MoreVertical } from 'lucide-react';

export interface ActionMenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export interface ActionMenuProps {
  label: string;
  items: ActionMenuItem[];
  align?: 'left' | 'right';
  trigger?: ReactNode;
  triggerClassName?: string;
}

export function ActionMenu({
  label,
  items,
  align = 'right',
  trigger,
  triggerClassName = '',
}: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const menuItems = Array.from(
          menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])') ?? [],
        );
        if (menuItems.length === 0) return;

        const currentIndex = menuItems.indexOf(document.activeElement as HTMLButtonElement);
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const nextIndex =
          currentIndex === -1
            ? delta === 1
              ? 0
              : menuItems.length - 1
            : (currentIndex + delta + menuItems.length) % menuItems.length;
        menuItems[nextIndex]?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => {
          const first = menuRef.current?.querySelector<HTMLButtonElement>(
            '[role="menuitem"]:not([disabled])',
          );
          first?.focus();
        }, 10);
      }
      return next;
    });
  };

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={trigger ? undefined : label}
        onClick={handleToggle}
        className={[
          'inline-flex items-center justify-center rounded-md cursor-pointer',
          'transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          trigger
            ? triggerClassName
            : 'min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] text-ink-secondary hover:bg-subtle hover:text-ink',
        ].join(' ')}
      >
        {trigger ?? <MoreVertical className="h-4 w-4" aria-hidden="true" />}
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          className={[
            'absolute top-full mt-1.5 z-40 min-w-[216px] rounded-md border border-line bg-surface shadow-md py-1 animate-menu-enter',
            align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left',
          ].join(' ')}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onSelect();
                triggerRef.current?.focus();
              }}
              className={[
                'w-full min-h-[44px] sm:min-h-[36px] px-3 flex items-center gap-2.5 text-left text-sm cursor-pointer',
                'transition-colors duration-100 disabled:opacity-50 disabled:cursor-not-allowed',
                'focus-visible:outline-none focus-visible:bg-subtle',
                item.danger
                  ? 'text-err hover:bg-err-surface'
                  : 'text-ink hover:bg-subtle',
              ].join(' ')}
            >
              {item.icon && <span className="shrink-0" aria-hidden="true">{item.icon}</span>}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

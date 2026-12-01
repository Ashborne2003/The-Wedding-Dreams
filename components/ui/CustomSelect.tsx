'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CustomOption {
  value: string;
  label: React.ReactNode;
  text: string;
  disabled: boolean;
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
}

interface CustomSelectProps {
  id?: string;
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

function getNodeText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getNodeText).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getNodeText(node.props.children);
  }
  return '';
}

export function CustomSelect({
  id,
  name,
  value,
  onValueChange,
  children,
  className,
  disabled = false,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: CustomSelectProps) {
  const generatedId = useId();
  const listboxId = `${id || generatedId}-listbox`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const options = useMemo(
    () =>
      React.Children.toArray(children).flatMap((child): CustomOption[] => {
        if (
          !React.isValidElement<React.OptionHTMLAttributes<HTMLOptionElement>>(
            child
          ) ||
          child.type !== 'option'
        ) {
          return [];
        }

        const label = child.props.children ?? child.props.value ?? '';
        const optionValue = String(child.props.value ?? getNodeText(label));
        return [
          {
            value: optionValue,
            label,
            text: getNodeText(label),
            disabled: Boolean(child.props.disabled),
          },
        ];
      }),
    [children]
  );
  const selectedIndex = options.findIndex((option) => option.value === value);
  const [activeIndex, setActiveIndex] = useState(
    selectedIndex >= 0 ? selectedIndex : 0
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !rootRef.current?.contains(target) &&
        !listboxRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    const closeOnViewportChange = (event: Event) => {
      if (listboxRef.current?.contains(event.target as Node)) return;
      setIsOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('scroll', closeOnViewportChange, true);
    window.addEventListener('resize', closeOnViewportChange);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', closeOnViewportChange, true);
      window.removeEventListener('resize', closeOnViewportChange);
    };
  }, [isOpen]);

  const setOpenAt = (index: number) => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const menuHeight = Math.min(options.length * 40, 240);
      const openAbove =
        window.innerHeight - rect.bottom < menuHeight + 16 &&
        rect.top > menuHeight + 16;
      setMenuPosition({
        top: openAbove ? rect.top - menuHeight - 8 : rect.bottom + 8,
        left: rect.left,
        width: rect.width,
      });
    }
    setActiveIndex(index);
    setIsOpen(true);
  };

  const moveActiveOption = (direction: 1 | -1) => {
    if (options.length === 0) return;
    setActiveIndex((current) => {
      for (let offset = 1; offset <= options.length; offset += 1) {
        const next =
          (current + direction * offset + options.length) % options.length;
        if (!options[next].disabled) return next;
      }
      return current;
    });
  };

  const selectOption = (option: CustomOption) => {
    if (option.disabled) return;
    onValueChange(option.value);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      if (!isOpen) {
        const currentIndex = selectedIndex >= 0 ? selectedIndex : 0;
        setOpenAt(currentIndex);
      } else {
        moveActiveOption(direction);
      }
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const indexes = options
        .map((option, index) => (option.disabled ? -1 : index))
        .filter((index) => index >= 0);
      if (indexes.length > 0) {
        setOpenAt(event.key === 'Home' ? indexes[0] : indexes[indexes.length - 1]);
      }
      return;
    }

    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      setIsOpen(false);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!isOpen) {
        setOpenAt(selectedIndex >= 0 ? selectedIndex : 0);
      } else if (options[activeIndex]) {
        selectOption(options[activeIndex]);
      }
    }
  };

  return (
    <div ref={rootRef} className="relative w-full">
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={
          isOpen ? `${listboxId}-option-${activeIndex}` : undefined
        }
        disabled={disabled}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          const nextTarget = event.relatedTarget as Node | null;
          if (
            !nextTarget ||
            (!rootRef.current?.contains(nextTarget) &&
              !listboxRef.current?.contains(nextTarget))
          ) {
            setIsOpen(false);
          }
        }}
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
          } else {
            setOpenAt(selectedIndex >= 0 ? selectedIndex : 0);
          }
        }}
        className={cn(
          'inline-flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-[#C59B27]/50 bg-[#FBF7F0] px-3.5 text-left text-sm text-[#1E1614] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#C59B27] disabled:cursor-not-allowed disabled:opacity-60',
          className
        )}
      >
        <span className="min-w-0 truncate">
          {selectedOption?.label ?? value}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-[#C59B27] transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen &&
        menuPosition &&
        typeof document !== 'undefined' &&
        createPortal(
          <ul
            ref={listboxRef}
            id={listboxId}
            role="listbox"
            data-lenis-prevent
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            style={{
              position: 'fixed',
              top: menuPosition.top,
              left: menuPosition.left,
              width: menuPosition.width,
            }}
            className="z-[9999] max-h-60 overflow-y-auto overscroll-contain rounded-xl border border-[#C59B27] bg-[#FBF7F0] py-1 text-[#1E1614] shadow-[0_12px_30px_-12px_rgba(30,22,20,0.35)]"
          >
            {options.map((option, index) => (
              <li
                key={`${option.value}-${index}`}
                id={`${listboxId}-option-${index}`}
                role="option"
                aria-selected={option.value === value}
                aria-disabled={option.disabled || undefined}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectOption(option)}
                className={cn(
                  'cursor-pointer px-3.5 py-2.5 text-sm transition-colors',
                  index === activeIndex && 'bg-[#F3EBE0]',
                  option.disabled && 'cursor-not-allowed opacity-50'
                )}
              >
                {option.label}
              </li>
            ))}
          </ul>,
          document.body
        )}
    </div>
  );
}

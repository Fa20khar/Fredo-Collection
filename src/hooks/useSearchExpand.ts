import { useState, useEffect, useRef, useCallback } from 'react';

interface UseSearchExpandOptions {
  itemCount: number;
  onSelectIndex?: (index: number) => void;
  onSubmitQuery?: () => void;
}

/**
 * Manages expanding header search state with auto-focus, outside-click dismissal,
 * Escape close with focus restoration, and keyboard arrow navigation.
 */
export function useSearchExpand({
  itemCount,
  onSelectIndex,
  onSubmitQuery,
}: UseSearchExpandOptions) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const close = useCallback((restoreFocus = false) => {
    setIsOpen(false);
    setActiveIndex(-1);
    if (restoreFocus) {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  const open = useCallback(() => {
    setIsOpen(true);
    setActiveIndex(-1);
  }, []);

  const toggle = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      if (!next) setActiveIndex(-1);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setQuery('');
    setActiveIndex(-1);
    inputRef.current?.focus();
  }, []);

  // Auto-focus input when opened
  useEffect(() => {
    if (!isOpen) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(id);
  }, [isOpen]);

  // Reset highlighted index when result count changes
  useEffect(() => {
    setActiveIndex((prev) => (prev >= itemCount ? -1 : prev));
  }, [itemCount]);

  // Outside click and global Escape handling
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        close(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, close]);

  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'ArrowDown') {
        if (itemCount === 0) return;
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % itemCount);
      } else if (e.key === 'ArrowUp') {
        if (itemCount === 0) return;
        e.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? itemCount - 1 : prev - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeIndex >= 0 && activeIndex < itemCount && onSelectIndex) {
          onSelectIndex(activeIndex);
        } else if (query.trim() && onSubmitQuery) {
          onSubmitQuery();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      }
    },
    [activeIndex, itemCount, onSelectIndex, onSubmitQuery, query, close]
  );

  return {
    isOpen,
    query,
    setQuery,
    activeIndex,
    setActiveIndex,
    open,
    close,
    toggle,
    clear,
    containerRef,
    inputRef,
    triggerRef,
    handleInputKeyDown,
  };
}

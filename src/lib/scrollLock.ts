import { useEffect } from 'react';

let lockCount = 0;
let savedHtmlOverflow = '';
let savedBodyOverflow = '';
let savedBodyPaddingRight = '';
let savedHtmlOverscroll = '';
let savedBodyOverscroll = '';

function onTouchMoveGuard(e: TouchEvent): void {
  const target = e.target as HTMLElement | null;
  const scrollContainer = target?.closest<HTMLElement>('[data-modal-scroll]');
  if (!scrollContainer) {
    e.preventDefault();
    return;
  }
  // If container has no internal scroll overflow, prevent touch chaining to page behind
  if (scrollContainer.scrollHeight <= scrollContainer.clientHeight + 1) {
    e.preventDefault();
  }
}

function lockScroll(): void {
  if (typeof window === 'undefined') return;
  lockCount += 1;
  if (lockCount !== 1) return;

  const html = document.documentElement;
  const body = document.body;
  savedHtmlOverflow = html.style.overflow;
  savedBodyOverflow = body.style.overflow;
  savedBodyPaddingRight = body.style.paddingRight;
  savedHtmlOverscroll = html.style.overscrollBehavior;
  savedBodyOverscroll = body.style.overscrollBehavior;

  const scrollbarWidth = window.innerWidth - html.clientWidth;
  if (scrollbarWidth > 0) {
    body.style.paddingRight = `${scrollbarWidth}px`;
  }
  html.style.overflow = 'hidden';
  body.style.overflow = 'hidden';
  html.style.overscrollBehavior = 'none';
  body.style.overscrollBehavior = 'none';

  document.addEventListener('touchmove', onTouchMoveGuard, { passive: false });
  window.dispatchEvent(new CustomEvent('serupai:scroll-lock', { detail: { locked: true } }));
}

function unlockScroll(): void {
  if (typeof window === 'undefined') return;
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount !== 0) return;

  const html = document.documentElement;
  const body = document.body;
  html.style.overflow = savedHtmlOverflow;
  body.style.overflow = savedBodyOverflow;
  body.style.paddingRight = savedBodyPaddingRight;
  html.style.overscrollBehavior = savedHtmlOverscroll;
  body.style.overscrollBehavior = savedBodyOverscroll;

  document.removeEventListener('touchmove', onTouchMoveGuard);
  window.dispatchEvent(new CustomEvent('serupai:scroll-lock', { detail: { locked: false } }));
}

/**
 * Locks background page scroll (both Lenis smooth scroll and native desktop/mobile touch scroll)
 * whenever a modal, lightbox, or overlay drawer is open.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    lockScroll();
    return () => {
      unlockScroll();
    };
  }, [locked]);
}

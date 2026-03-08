/**
 * tvScroll — Scroll otimizado para TV Box.
 * Considera a "safe area" (overscan) que TVs cortam nas bordas.
 */

// Margem segura para overscan de TVs (em pixels)
const TV_SAFE_MARGIN = 48;

function getScrollableAncestor(element: HTMLElement): HTMLElement | null {
  let parent = element.parentElement;
  while (parent) {
    const styles = window.getComputedStyle(parent);
    const overflowY = styles.overflowY || '';
    const overflow = styles.overflow || '';
    const canScrollY = /(auto|scroll|overlay)/i.test(overflowY) || /(auto|scroll|overlay)/i.test(overflow);
    if (canScrollY && parent.scrollHeight > parent.clientHeight) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

/**
 * Faz scroll suave até o elemento focado,
 * garantindo que ele fique dentro da safe area da TV.
 */
export function scrollToFocusedElement(element: HTMLElement): void {
  // Primeiro: scroll padrão para ficar visível
  element.scrollIntoView({
    behavior: 'smooth',
    block: 'nearest',
    inline: 'nearest',
  });

  // Depois: compensar overscan
  requestAnimationFrame(() => {
    const scrollContainer = getScrollableAncestor(element);
    const rect = element.getBoundingClientRect();
    const containerRect = scrollContainer?.getBoundingClientRect();
    const viewportTop = containerRect ? containerRect.top : 0;
    const viewportBottom = containerRect ? containerRect.bottom : window.innerHeight;

    // Se o elemento está muito perto do topo (dentro da zona de overscan)
    if (rect.top < viewportTop + TV_SAFE_MARGIN) {
      const deltaTop = rect.top - (viewportTop + TV_SAFE_MARGIN);
      if (scrollContainer) {
        scrollContainer.scrollBy({ top: deltaTop, behavior: 'smooth' });
      } else {
        window.scrollBy({ top: deltaTop, behavior: 'smooth' });
      }
    }

    // Se o elemento está muito perto do fundo
    if (rect.bottom > viewportBottom - TV_SAFE_MARGIN) {
      const deltaBottom = rect.bottom - (viewportBottom - TV_SAFE_MARGIN);
      if (scrollContainer) {
        scrollContainer.scrollBy({ top: deltaBottom, behavior: 'smooth' });
      } else {
        window.scrollBy({ top: deltaBottom, behavior: 'smooth' });
      }
    }
  });
}

/**
 * Scroll horizontal otimizado dentro de um container de row.
 * Centraliza o elemento focado no container.
 */
export function scrollRowToElement(
  scrollContainer: HTMLElement,
  element: HTMLElement
): void {
  const containerRect = scrollContainer.getBoundingClientRect();
  const elRect = element.getBoundingClientRect();
  const offset = element.offsetLeft - containerRect.width / 2 + elRect.width / 2;
  scrollContainer.scrollTo({
    left: Math.max(0, offset),
    behavior: 'smooth',
  });
}

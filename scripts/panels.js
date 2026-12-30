// Keep keyboard focus visible when Tab moves beyond the open panel.
if ('hidePopover' in HTMLElement.prototype) {
  document.addEventListener('focusin', (event) => {
    if (!event.target.matches(':focus-visible')) return;
    const panel = document.querySelector('.panel:popover-open');
    if (panel && !panel.contains(event.target)) panel.hidePopover();
  });
}

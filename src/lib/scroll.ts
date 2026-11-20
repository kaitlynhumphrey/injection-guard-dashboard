/** On narrow screens the detail panel sits below the list, so bring it into view after a pick. */
export function scrollToDetailOnMobile() {
  if (window.matchMedia('(max-width: 900px)').matches) {
    document.getElementById('detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

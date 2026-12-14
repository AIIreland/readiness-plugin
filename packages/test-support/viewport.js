/** Measure actual document overflow in CSS pixels, independent of screenshots. */
export async function horizontalOverflow(page) {
  return page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
}

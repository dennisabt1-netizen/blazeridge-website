// Shared by the static pages and subsequent client-side navigations.
(() => {
  const valid = new Set(['onepager', 'business-website', 'shop-experience']);
  const target = url => {
    const slug = url.searchParams.get('paket') || location.pathname.match(/\/shop\/([^/]+)/)?.[1];
    const dest = new URL('/anfrage/', location.origin);
    dest.searchParams.set('paket', 'website');
    if (valid.has(slug)) dest.searchParams.set('design', slug);
    return dest.href;
  };
  const oldPath = /^\/webdesign\/anfrage(?:\/index\.html|\/)?$/;
  if (oldPath.test(location.pathname)) {
    location.replace(target(new URL(location.href)));
    return;
  }
  // The Webdesign router may insert links after loading or intercept static links.
  document.addEventListener('click', event => {
    const a = event.target.closest?.('a[href]');
    if (!a || a.origin !== location.origin || event.defaultPrevented || a.hasAttribute('download')) return;
    if (oldPath.test(a.pathname)) a.href = target(new URL(a.href));
    else if (a.pathname !== '/anfrage/') return;
    event.stopPropagation(); // Leave default navigation and modifier keys to the browser.
  }, true);
})();

/* MSH Prime · Portfolio interactions · 4.3.13 */
(() => {
  'use strict';
  if (window.mshPrimePortfolio) {
    window.mshPrimePortfolio.init();
    return;
  }

  function initialize(root) {
    if (root.dataset.mpReady) return;
    root.dataset.mpReady = 'true';

    root.querySelectorAll('[data-mp-compare]').forEach(compare => {
      const slider = compare.querySelector('[data-mp-wipe-slider]');
      const wipe = compare.querySelector('[data-mp-wipe]');
      const buttons = [...compare.querySelectorAll('[data-mp-select]')];
      if (slider && wipe) {
        const update = () => {
          const value = Math.max(0, Math.min(100, Number(slider.value) || 0));
          wipe.style.setProperty('--mp-split', `${value}%`);
          slider.setAttribute('aria-valuetext', `${value} % Vorher, ${100 - value} % Nachher`);
          const state = value === 100 ? 'before' : value === 0 ? 'after' : 'compare';
          buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mpSelect === state)));
          // Keep a fully clipped link out of the keyboard tab order.
          compare.querySelector('[data-mp-stage="before"] a')?.setAttribute('tabindex', value === 0 ? '-1' : '0');
          compare.querySelector('[data-mp-stage="after"] a')?.setAttribute('tabindex', value === 100 ? '-1' : '0');
        };
        slider.addEventListener('input', update);
        buttons.forEach(button => button.addEventListener('click', () => {
          slider.value = button.dataset.mpSelect === 'before' ? 100 : button.dataset.mpSelect === 'after' ? 0 : 50;
          update();
        }));
        update();
      } else {
        buttons.forEach(button => button.addEventListener('click', () => {
          compare.dataset.mpState = button.dataset.mpSelect;
          buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        }));
      }
    });

    root.querySelectorAll('[data-mp-carousel]').forEach(carousel => {
      const slides = [...carousel.children].filter(el => el.matches('[data-mp-compare]'));
      const controls = carousel.querySelector('.mp-carousel-controls');
      const count = carousel.querySelector('[data-mp-carousel-count]');
      const announcement = carousel.querySelector('[data-mp-carousel-status]');
      if (slides.length < 2) return;
      let current = 0;
      const show = (announce = false) => {
        slides.forEach((slide, index) => {
          slide.hidden = index !== current;
          slide.setAttribute('role', 'group');
          slide.setAttribute('aria-roledescription', 'Folie');
          slide.setAttribute('aria-label', `${index + 1} von ${slides.length}`);
        });
        if (count) count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
        if (announcement && announce) announcement.textContent = `${current + 1} von ${slides.length}: ${slides[current].querySelector('.mp-index')?.textContent || ''}`;
      };
      const step = delta => {
        current = (current + delta + slides.length) % slides.length;
        show(true);
      };
      carousel.dataset.mpCarouselReady = 'true';
      if (controls) controls.hidden = false;
      carousel.querySelectorAll('[data-mp-carousel-step]').forEach(button => {
        button.hidden = false;
        button.addEventListener('click', () => step(Number(button.dataset.mpCarouselStep)));
      });
      carousel.addEventListener('keydown', event => {
        if (!event.target.closest('.mp-carousel-controls')) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          step(event.key === 'ArrowLeft' ? -1 : 1);
        }
      });
      show();
    });

    const tiles = [...root.querySelectorAll('[data-mp-tile]')];
    const filters = [...root.querySelectorAll('[data-mp-filter]')];
    const more = root.querySelector('[data-mp-more]');
    const status = root.querySelector('[data-mp-status]');
    let filter = 'all';
    let limit = 6;
    const belongsTo = (tile, category) => category === 'all' || (tile.dataset.mpCategories || '').split(' ').includes(category);
    const matches = () => tiles.filter(tile => belongsTo(tile, filter));
    const refresh = () => {
      const subset = matches();
      const visible = new Set(subset.slice(0, limit));
      tiles.forEach(tile => { tile.hidden = !visible.has(tile); });
      if (more) more.hidden = limit >= subset.length;
      if (status) status.textContent = `${Math.min(limit, subset.length)} von ${subset.length} Bildern`;
      filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mpFilter === filter)));
    };
    if (tiles.length) {
      const filterbar = root.querySelector('[data-mp-filters]');
      if (filterbar) filterbar.hidden = false;
      filters.forEach(button => {
        const total = tiles.filter(tile => belongsTo(tile, button.dataset.mpFilter)).length;
        const badge = document.createElement('span');
        badge.className = 'mp-filter-count';
        badge.textContent = total;
        badge.setAttribute('aria-hidden', 'true');
        button.setAttribute('aria-label', `${button.textContent.trim()}, ${total} Bilder`);
        button.append(badge);
        button.addEventListener('click', () => { filter = button.dataset.mpFilter; limit = 6; refresh(); });
      });
      more?.addEventListener('click', () => {
        const next = matches()[limit];
        limit += 6;
        refresh();
        next?.querySelector('a')?.focus({preventScroll: true});
      });
      refresh();
    }

    // Mark the visible page section without moving focus or changing the URL.
    const sectionLinks = [...root.querySelectorAll('.mp-subnav a')];
    if (sectionLinks.length && 'IntersectionObserver' in window) {
      const visibleSections = new Map();
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => visibleSections.set(entry.target.id, entry.isIntersecting));
        const active = sectionLinks.find(link => visibleSections.get(link.hash.slice(1)));
        sectionLinks.forEach(link => {
          if (link === active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      }, {rootMargin: '-140px 0px -50% 0px', threshold: 0});
      sectionLinks.forEach(link => { const section = root.querySelector(link.hash); if (section) observer.observe(section); });
    }

    const dialog = root.querySelector('.mp-dialog');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const image = dialog.querySelector('img');
    const label = dialog.querySelector('.mp-dialog-label');
    const count = dialog.querySelector('.mp-dialog-count');
    let active = [], index = 0, opener = null, bodyOverflow = '', htmlOverflow = '';
    const render = () => {
      const link = active[index];
      if (!link) return;
      image.src = link.href;
      image.alt = link.querySelector('img')?.alt || '';
      label.textContent = image.alt;
      count.textContent = `${index + 1} / ${active.length}`;
      dialog.querySelectorAll('[data-mp-step]').forEach(button => { button.hidden = active.length < 2; });
    };
    const step = delta => {
      if (!active.length) return;
      index = (index + delta + active.length) % active.length;
      render();
    };
    root.addEventListener('click', event => {
      const link = event.target.closest('[data-mp-open]');
      if (!link || !root.contains(link) || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      opener = link;
      const comparison = link.closest('[data-mp-compare]');
      const featured = link.closest('[data-mp-featured]');
      active = comparison ? [...comparison.querySelectorAll('[data-mp-open]')]
        : link.closest('[data-mp-tile]') ? matches().map(tile => tile.querySelector('[data-mp-open]')).filter(Boolean)
        : featured ? [...featured.querySelectorAll('[data-mp-open]')] : [link];
      if (!active.includes(link)) active = [link];
      index = active.indexOf(link);
      render();
      bodyOverflow = document.body.style.overflow;
      htmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      dialog.showModal();
    });
    dialog.querySelector('[data-mp-close]')?.addEventListener('click', () => dialog.close());
    dialog.querySelectorAll('[data-mp-step]').forEach(button => button.addEventListener('click', () => step(Number(button.dataset.mpStep))));
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    dialog.addEventListener('close', () => {
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = htmlOverflow;
      image.removeAttribute('src');
      opener?.focus({preventScroll: true});
    });
    let touch = null;
    image.addEventListener('touchstart', event => {
      touch = event.touches.length === 1 ? {x: event.touches[0].clientX, y: event.touches[0].clientY} : null;
    }, {passive: true});
    image.addEventListener('touchcancel', () => { touch = null; }, {passive: true});
    image.addEventListener('touchend', event => {
      if (!touch || event.touches.length || window.visualViewport?.scale > 1) { touch = null; return; }
      const dx = event.changedTouches[0].clientX - touch.x;
      const dy = event.changedTouches[0].clientY - touch.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
      touch = null;
    }, {passive: true});
  }

  const init = () => document.querySelectorAll('[data-mp-portfolio]').forEach(initialize);
  window.mshPrimePortfolio = {init};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
  // Elementor may insert a fresh widget after the initial document render.
  new MutationObserver(records => {
    if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 &&
      (node.matches?.('[data-mp-portfolio]') || node.querySelector?.('[data-mp-portfolio]'))))) init();
  }).observe(document.documentElement, {childList: true, subtree: true});
})();

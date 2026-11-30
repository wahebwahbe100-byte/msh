/* MSH Prime · Projects gallery and before/after · 4.3.16 */
(() => {
  'use strict';
  if (window.mshPrimeProjectsGallery) {
    window.mshPrimeProjectsGallery.init();
    return;
  }
  function initialize(root) {
    if (root.dataset.mppReady) return;
    root.dataset.mppReady = 'true';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const animations = new WeakMap();
    const animate = (element, frames, duration = 500) => {
      animations.get(element)?.cancel();
      if (!element || reducedMotion.matches || typeof element.animate !== 'function') return;
      animations.set(element, element.animate(frames, {
        duration, easing: 'cubic-bezier(.22,1,.36,1)'
      }));
    };

    // Reveal each row gently as it enters the viewport. Content stays visible
    // without JavaScript, without IntersectionObserver, and with reduced motion.
    let revealObserver = null;
    if (!reducedMotion.matches && 'IntersectionObserver' in window) {
      revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.removeAttribute('data-mpp-pending');
          revealObserver.unobserve(entry.target);
        });
      }, {threshold: 0.06, rootMargin: '0px 0px -24px 0px'});
      root.querySelectorAll('.mpp-intro-copy, .mpp-transform-heading, .mpp-comparison, .mpp-card, .mpp-extras, .mpp-cta-inner').forEach(element => {
        element.classList.add('mpp-reveal');
        element.setAttribute('data-mpp-pending', '');
        revealObserver.observe(element);
      });
    }
    root.addEventListener('focusin', event => {
      const pending = event.target.closest('[data-mpp-pending]');
      if (!pending) return;
      pending.removeAttribute('data-mpp-pending');
      revealObserver?.unobserve(pending);
    });
    reducedMotion.addEventListener('change', () => {
      if (!reducedMotion.matches) return;
      revealObserver?.disconnect();
      root.querySelectorAll('[data-mpp-pending]').forEach(element => element.removeAttribute('data-mpp-pending'));
      root.getAnimations?.({subtree: true}).forEach(animation => animation.cancel());
    });

    root.querySelectorAll('[data-mpp-comparison]').forEach(comparison => {
      const projects = [...comparison.querySelectorAll('[data-mpp-comparison-project]')];
      const controls = comparison.querySelector('[data-mpp-comparison-controls]');
      const count = comparison.querySelector('[data-mpp-comparison-count]');
      const currentLabel = comparison.querySelector('[data-mpp-comparison-current]');
      const announcement = comparison.querySelector('[data-mpp-comparison-status]');
      if (!projects.length) return;
      comparison.dataset.mppComparisonReady = 'true';
      let current = 0;
      const show = (announce = false) => {
        projects.forEach((project, index) => {
          project.hidden = index !== current;
          project.setAttribute('role', 'group');
          project.setAttribute('aria-roledescription', 'Folie');
          project.setAttribute('aria-label', `${index + 1} von ${projects.length}`);
        });
        const title = projects[current].querySelector('.mpp-project-type').textContent.trim();
        if (currentLabel) currentLabel.textContent = title;
        if (count) count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`;
        if (announce && announcement) announcement.textContent = `${current + 1} von ${projects.length}: ${title}`;
      };
      const step = delta => {
        current = (current + delta + projects.length) % projects.length;
        show(true);
        animate(projects[current], [
          {opacity: 0.25, transform: `translateX(${delta > 0 ? 16 : -16}px)`},
          {opacity: 1, transform: 'translateX(0)'}
        ], 600);
      };
      comparison.querySelectorAll('[data-mpp-project-step]').forEach(button => {
        button.addEventListener('click', () => step(Number(button.dataset.mppProjectStep)));
      });
      comparison.querySelector('.mpp-comparison-navigation')?.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          step(event.key === 'ArrowLeft' ? -1 : 1);
        }
      });
      if (controls) controls.hidden = projects.length < 2;
      show();
    });

    const cards = [...root.querySelectorAll('[data-mpp-card]')];
    const filters = [...root.querySelectorAll('[data-mpp-filter]')];
    const status = root.querySelector('[data-mpp-status]');
    const filterbar = root.querySelector('[data-mpp-filters]');
    const grid = root.querySelector('.mpp-grid');
    let category = 'all';
    const matches = () => cards.filter(card => category === 'all' || (card.dataset.category || '').split(' ').includes(category));
    const refresh = (transition = false) => {
      const matched = matches();
      const subset = new Set(matched);
      matched.forEach((card, index) => card.style.setProperty('--mpp-reveal-delay', `${(index % 3) * 75}ms`));
      cards.forEach(card => { card.hidden = !subset.has(card); });
      filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mppFilter === category)));
      if (status) status.textContent = `${subset.size} ${subset.size === 1 ? 'Bild' : 'Bilder'} ${category === 'all' ? 'in unserer Galerie' : 'in dieser Kategorie'}`;
      if (transition && grid) animate(grid, [
        {opacity: 0.25, transform: 'translateY(10px)'},
        {opacity: 1, transform: 'translateY(0)'}
      ], 500);
    };
    filters.forEach(button => button.addEventListener('click', () => {
      if (category === button.dataset.mppFilter) return;
      category = button.dataset.mppFilter;
      refresh(true);
    }));
    if (filterbar) filterbar.hidden = false;
    refresh();

    // Keep existing links to the project's video section useful.
    const videoDetails = root.querySelector('.mpp-video-details');
    const video = videoDetails?.querySelector('video');
    const revealVideo = () => { if (location.hash === '#projektvideo' && videoDetails) videoDetails.open = true; };
    revealVideo();
    window.addEventListener('hashchange', revealVideo);
    videoDetails?.addEventListener('toggle', () => { if (!videoDetails.open) video?.pause(); });

    const dialog = root.querySelector('.mpp-dialog');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const image = dialog.querySelector('.mpp-view > img');
    const caption = dialog.querySelector('.mpp-caption');
    const count = dialog.querySelector('.mpp-count');
    const error = dialog.querySelector('.mpp-image-error');
    const arrows = [...dialog.querySelectorAll('[data-mpp-step]')];
    let active = [], index = 0, opener = null, savedOverflow = null;
    image.addEventListener('load', () => {
      if (dialog.open) animate(image, [{opacity: 0.2}, {opacity: 1}], 350);
    });
    const render = () => {
      const card = active[index];
      if (!card) return;
      image.hidden = false;
      error.hidden = true;
      image.alt = card.querySelector('img')?.alt || card.querySelector('h3')?.textContent || '';
      image.src = card.href;
      caption.textContent = image.alt;
      count.textContent = `${index + 1} / ${active.length}`;
      arrows.forEach(button => { button.hidden = active.length < 2; });
    };
    image.addEventListener('error', () => { image.hidden = true; error.hidden = false; });
    const step = delta => {
      if (!active.length) return;
      index = (index + delta + active.length) % active.length;
      render();
    };
    root.addEventListener('click', event => {
      const card = event.target.closest('[data-mpp-card], [data-mpp-compare-image]');
      if (!card || !root.contains(card) || card.closest('[hidden]') || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const comparison = card.closest('[data-mpp-comparison-project]');
      active = comparison ? [...comparison.querySelectorAll('[data-mpp-compare-image]')] : matches();
      index = active.indexOf(card);
      opener = card;
      render();
      savedOverflow = [document.body.style.overflow, document.documentElement.style.overflow];
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      dialog.showModal();
    });
    dialog.querySelector('[data-mpp-close]').addEventListener('click', () => dialog.close());
    arrows.forEach(button => button.addEventListener('click', () => step(Number(button.dataset.mppStep))));
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      if (savedOverflow) {
        document.body.style.overflow = savedOverflow[0];
        document.documentElement.style.overflow = savedOverflow[1];
        savedOverflow = null;
      }
      image.removeAttribute('src');
      if (opener?.isConnected) opener.focus({preventScroll: true});
    });
    let touch = null;
    image.addEventListener('touchstart', event => {
      touch = event.touches.length === 1 ? {x:event.touches[0].clientX,y:event.touches[0].clientY} : null;
    }, {passive:true});
    image.addEventListener('touchcancel', () => { touch = null; }, {passive:true});
    image.addEventListener('touchend', event => {
      if (!touch || event.touches.length || window.visualViewport?.scale > 1) { touch = null; return; }
      const dx = event.changedTouches[0].clientX - touch.x;
      const dy = event.changedTouches[0].clientY - touch.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
      touch = null;
    }, {passive:true});
  }
  const init = () => document.querySelectorAll('[data-mpp-gallery]').forEach(initialize);
  window.mshPrimeProjectsGallery = {init};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
  // Elementor can replace the widget while changing an editable image or text.
  new MutationObserver(records => {
    if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 &&
      (node.matches?.('[data-mpp-gallery]') || node.querySelector?.('[data-mpp-gallery]'))))) init();
  }).observe(document.documentElement, {childList:true, subtree:true});
})();

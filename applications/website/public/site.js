const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');

const header = document.querySelector('.site-header');
if (header) {
  let queued = false;
  const update = () => {
    queued = false;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(update);
  }, { passive: true });
  update();
}

const menu = document.querySelector('.menu');
if (menu) {
  const toggle = menu.querySelector('summary');
  const close = () => {
    menu.open = false;
  };
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !menu.open) return;
    close();
    toggle.focus();
  });
  // The backdrop is the menu's own ::after, so its clicks target the menu element.
  document.addEventListener('click', event => {
    const { target } = event;
    if (menu.open && (target === menu || !menu.contains(target) || target.closest('.menu-panel a'))) close();
  });
  window.matchMedia('(min-width: 60.01rem)').addEventListener('change', event => {
    if (event.matches) close();
  });
  window.addEventListener('pagehide', close);
}

const revealTargets = '.section-heading, .cards > .card, .steps > li, .callout, .split > *, .service-detail > *, .prose > *, .form-panel, .form-aside';
if (motion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      const settle = event => {
        if (event.target !== target) return;
        target.removeEventListener('transitionend', settle);
        target.classList.remove('reveal');
      };
      target.addEventListener('transitionend', settle);
      target.classList.remove('reveal-pending');
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const target of document.querySelectorAll(revealTargets)) {
    if (target.getBoundingClientRect().top <= window.innerHeight) continue;
    target.classList.add('reveal', 'reveal-pending');
    observer.observe(target);
  }
}

if (motion.matches && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const cards = [...document.querySelectorAll('.card')];
  // Every card tracks the pointer, so the light on a border carries over to its neighbours.
  cards[0]?.parentElement.addEventListener('pointermove', event => {
    const boxes = cards.map(card => card.getBoundingClientRect());
    cards.forEach((card, index) => {
      card.style.setProperty('--spot-x', `${Math.round(event.clientX - boxes[index].left)}px`);
      card.style.setProperty('--spot-y', `${Math.round(event.clientY - boxes[index].top)}px`);
    });
  });
}

const figure = document.querySelector('.figure');
if (figure && motion.matches) {
  const toggle = figure.querySelector('.motion-toggle');
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const paused = figure.classList.toggle('is-paused');
    toggle.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([{ isIntersecting }]) => figure.classList.toggle('is-away', !isIntersecting)).observe(figure);
  }
}

// The report lights up the part whose explanation is in the middle of the screen.
const anatomy = document.querySelector('.anatomy');
if (anatomy && motion.matches && 'IntersectionObserver' in window && window.matchMedia('(min-width: 48.01rem) and (min-height: 45rem)').matches) {
  const notes = [...anatomy.querySelectorAll('.notes > li')];
  const parts = [...anatomy.querySelectorAll('.report-part')];
  const show = current => [notes, parts].forEach(items => items.forEach((item, index) => item.classList.toggle('is-current', index === current)));
  anatomy.classList.add('is-tracked');
  show(0);
  const reading = new IntersectionObserver(entries => {
    const entry = entries.find(({ isIntersecting }) => isIntersecting);
    if (entry) show(notes.indexOf(entry.target));
  }, { rootMargin: '-50% 0px -50% 0px' });
  for (const note of notes) reading.observe(note);
}

// The catalog holds every service unless it was opened on one group, so it can filter in place.
const filters = [...document.querySelectorAll('.filters a')];
if (filters[0]?.getAttribute('aria-current')) {
  const services = [...document.querySelectorAll('.catalog .card')];
  const choose = group => {
    for (const filter of filters) {
      if (filter.dataset.group === group) filter.setAttribute('aria-current', 'page');
      else filter.removeAttribute('aria-current');
    }
    for (const service of services) {
      service.classList.remove('reveal', 'reveal-pending');
      service.hidden = Boolean(group) && service.dataset.group !== group;
    }
    if (figure) figure.dataset.group = group;
  };
  const change = group => {
    if (!motion.matches || !document.startViewTransition) {
      choose(group);
      return;
    }
    const name = named => services.forEach((service, index) => { service.style.viewTransitionName = named ? `service-${index}` : ''; });
    name(true);
    document.startViewTransition(() => choose(group)).finished.finally(() => name(false));
  };
  for (const filter of filters) {
    filter.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (filter.getAttribute('aria-current')) return;
      window.history.pushState(null, '', filter.getAttribute('href'));
      change(filter.dataset.group);
    });
  }
  window.addEventListener('popstate', () => {
    const group = new URLSearchParams(window.location.search).get('group');
    choose(filters.some(filter => filter.dataset.group === group) ? group : '');
  });
}

// The icon of an opened service travels to its page.
function releaseIcons() {
  for (const icon of document.querySelectorAll('.card-icon')) icon.style.viewTransitionName = '';
}
document.addEventListener('click', event => {
  const icon = event.target.closest?.('.card-link')?.closest('.card').querySelector('.card-icon');
  if (!icon || !motion.matches) return;
  releaseIcons();
  icon.style.viewTransitionName = 'service-icon';
});
window.addEventListener('pageshow', releaseIcons);

// iOS Safari only applies :active styles while a touch listener is registered.
document.addEventListener('touchstart', () => {}, { passive: true });

const inquiry = document.querySelector('form[method="post"]');
const submit = inquiry?.querySelector('button[type="submit"]');
if (submit) {
  const fields = [...inquiry.querySelectorAll('[required]')];
  const measure = () => {
    const filled = fields.filter(field => field.validity.valid).length;
    inquiry.parentElement.style.setProperty('--filled', String(filled / fields.length));
  };
  inquiry.addEventListener('input', measure);
  measure();
  const label = submit.textContent;
  inquiry.addEventListener('submit', () => {
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submit.textContent = 'Sending inquiry…';
  });
  window.addEventListener('pageshow', () => {
    measure();
    submit.disabled = false;
    submit.removeAttribute('aria-busy');
    submit.textContent = label;
  });
}

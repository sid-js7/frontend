(function () {
  var root = document.documentElement;
  var theme = 'dark';
  try {
    var saved = localStorage.getItem('graxarena-theme');
    if (saved === 'light' || saved === 'dark') theme = saved;
    else if (window.matchMedia('(prefers-color-scheme: light)').matches) theme = 'light';
  } catch {
    /* storage blocked: keep default */
  }
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
  // Enables scroll-reveal and intro styles only when JS runs and motion is allowed.
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('motion', 'intro');
})();

// Antes de pintar: aplica el tema elegido o el del sistema y evita el destello.
(function () {
  var stored = localStorage.getItem('potronet-theme-preference');
  var dark = stored ? stored === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  if (dark) document.documentElement.classList.add('dark');
})();

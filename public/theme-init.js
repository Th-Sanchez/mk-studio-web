;(function () {
  try {
    if (localStorage.getItem('mk_studio_theme') === 'dark') {
      document.documentElement.classList.add('dark')
    }
  } catch {
    // Ignora falhas de acesso ao localStorage em ambientes restritos
  }
})()


(() => {
  const THEME_KEY = "csi-tools-theme";
  const root = document.documentElement;

  // Recupera o tema salvo
  function getSavedTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === "dark"
        ? "dark"
        : "light";
    } catch (error) {
      return "dark";
    }
  }

  // Aplica e salva o tema
  function applyTheme(theme) {
    const normalizedTheme = theme === "dark" ? "dark" : "light";

    root.setAttribute("data-theme", normalizedTheme);

    try {
      localStorage.setItem(THEME_KEY, normalizedTheme);
    } catch (error) {
      // Continua funcionando mesmo se o armazenamento estiver indisponível.
    }
  }

  // Aplica o tema antes da renderização
  applyTheme(getSavedTheme());

  // Alternância do tema
  document.addEventListener("click", (event) => {
    const toggle = event.target.closest("#themeToggle");

    if (!toggle) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const currentTheme = root.getAttribute("data-theme");

    applyTheme(currentTheme === "dark" ? "light" : "dark");
  }, true);

})();

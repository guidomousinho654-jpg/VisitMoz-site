(() => {
  const languageButton = document.querySelector(".language-button");
  const menuToggle = document.querySelector(".menu-toggle");
  const navLinks = document.querySelector(".nav-links");
  const supportedLanguages = ["pt", "en"];

  function updateLanguage(language) {
    if (!supportedLanguages.includes(language)) return;

    document.documentElement.lang = language;
    document.querySelectorAll("[data-pt][data-en]").forEach((element) => {
      element.innerHTML = element.dataset[language];
    });
    document.querySelectorAll("[data-alt-pt][data-alt-en]").forEach((element) => {
      element.alt = element.dataset[language === "pt" ? "altPt" : "altEn"];
    });

    if (languageButton) {
      languageButton.textContent = language === "pt" ? "EN" : "PT";
      languageButton.setAttribute(
        "aria-label",
        language === "pt" ? "Change language to English" : "Mudar idioma para português"
      );
    }

    try {
      localStorage.setItem("visitmoz-language", language);
    } catch (error) {
      // A página continua funcional mesmo quando o armazenamento não está disponível.
    }
  }

  let language = "pt";
  try {
    const savedLanguage = localStorage.getItem("visitmoz-language");
    if (supportedLanguages.includes(savedLanguage)) language = savedLanguage;
  } catch (error) {
    // O idioma português é usado como padrão.
  }
  updateLanguage(language);

  languageButton?.addEventListener("click", () => {
    updateLanguage(document.documentElement.lang === "pt" ? "en" : "pt");
  });

  menuToggle?.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Abrir menu" : "Fechar menu");
    navLinks?.classList.toggle("is-open", !isOpen);
  });

  navLinks?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle?.setAttribute("aria-expanded", "false");
      menuToggle?.setAttribute("aria-label", "Abrir menu");
      navLinks.classList.remove("is-open");
    });
  });

  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
  });
})();

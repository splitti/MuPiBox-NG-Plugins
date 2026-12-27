// MuPiBox NG draws the list on the touchscreen itself and opens every page in
// an isolated browser. This page is only seen in the preview of the web admin.
(() => {
  "use strict";
  const texts = {
    de: "Die freigegebenen Seiten öffnen sich am Touchscreen der MuPiBox. Eltern legen sie in der Verwaltung unter Links fest.",
    en: "The approved pages open on the touchscreen of the MuPiBox. Parents choose them in the web administration under Links.",
    es: "Las páginas permitidas se abren en la pantalla táctil de la MuPiBox. Los padres las eligen en la administración, en Enlaces.",
    fr: "Les pages autorisées s’ouvrent sur l’écran tactile de la MuPiBox. Les parents les choisissent dans l’administration, sous Liens.",
    it: "Le pagine consentite si aprono sul touchscreen della MuPiBox. I genitori le scelgono nell’amministrazione, in Link.",
    nl: "De toegestane pagina’s openen op het touchscreen van de MuPiBox. Ouders kiezen ze in het beheer onder Links.",
    sv: "De godkända sidorna öppnas på MuPiBox pekskärm. Föräldrar väljer dem i administrationen under Länkar.",
  };
  const language = (navigator.language || "de").slice(0, 2).toLowerCase();
  document.documentElement.lang = language in texts ? language : "en";
  document.getElementById("text").textContent = texts[language] || texts.en;
})();

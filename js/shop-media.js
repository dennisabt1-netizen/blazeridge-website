/* ============================================================================
 * BLAZERIDGE – Vorstellvideos in den Shop-Karten
 * ----------------------------------------------------------------------------
 * Die Videos laufen stumm und in Schleife, aber nur, solange die Karte im Bild
 * ist. Geladen wird erst beim ersten Abspielen (data-src). Jede Karte hat einen
 * Knopf zum Anhalten. Bei "weniger Bewegung" oder Datensparmodus startet nichts
 * von selbst; das Vorschaubild bleibt stehen, bis man auf Abspielen tippt.
 * ========================================================================== */
(function () {
  var videos = Array.prototype.slice.call(document.querySelectorAll("video.sku-video[data-src]"));
  if (!videos.length) return;
  var calm = false;
  try { calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  try { if (navigator.connection && navigator.connection.saveData) calm = true; } catch (e) {}
  var ICON_PAUSE = "M7 5h3v14H7zM14 5h3v14h-3z";
  var ICON_PLAY = "M8 5v14l11-7z";

  videos.forEach(function (video) {
    var wanted = !calm;      // soll laufen, wenn sichtbar
    var visible = false;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "sku-play";
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "currentColor");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    svg.appendChild(path);
    button.appendChild(svg);
    video.parentNode.appendChild(button);

    function paint() {
      var playing = wanted;
      path.setAttribute("d", playing ? ICON_PAUSE : ICON_PLAY);
      button.setAttribute("aria-label", playing ? "Vorstellvideo anhalten" : "Vorstellvideo abspielen");
    }
    function sync() {
      if (wanted && visible) {
        if (!video.getAttribute("src")) video.setAttribute("src", video.getAttribute("data-src"));
        var p = video.play();
        if (p && p.catch) p.catch(function (err) {
          if (err && err.name === "AbortError") return;   // pause() kam dazwischen (aus dem Bild gescrollt)
          wanted = false; paint();                         // Autoplay abgelehnt oder Datei nicht ladbar: Knopf zeigt wieder "abspielen"
        });
      } else {
        video.pause();
      }
    }
    button.addEventListener("click", function () { wanted = !wanted; paint(); sync(); });
    paint();

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        sync();
      }, { threshold: 0.35 }).observe(video);
    } else {
      visible = true;
      sync();
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) video.pause(); else sync();
    });
  });
})();

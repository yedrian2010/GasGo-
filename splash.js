(function () {
  function startSplash() {
    const splash = document.getElementById("gasgo-splash");

    if (!splash) return;

    setTimeout(() => {
      splash.classList.add("gasgo-hide");

      setTimeout(() => {
        splash.remove();
      }, 400);

    }, 2500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startSplash);
  } else {
    startSplash();
  }
})();

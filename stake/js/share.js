// Share buttons: the phone's own share sheet when there is one, otherwise the clipboard.
// <button data-share="message" data-title="title" data-status="id of a status line" hidden>
{
  const url = document.querySelector('link[rel="canonical"]').href;

  for (const button of document.querySelectorAll("[data-share]")) {
    if (!navigator.share && !navigator.clipboard?.writeText) continue;
    const status = document.getElementById(button.dataset.status);
    let clear;
    button.hidden = false;
    const say = (text) => {
      status.textContent = text;
      clearTimeout(clear);
      clear = setTimeout(() => { status.textContent = ""; }, 5000);
    };

    button.addEventListener("click", async () => {
      if (navigator.share) {
        try {
          await navigator.share({ title: button.dataset.title, text: button.dataset.share, url });
          return;
        } catch (error) {
          if (error.name === "AbortError") return;
        }
      }

      try {
        await navigator.clipboard.writeText(`${button.dataset.share} ${url}`);
        say("Link copied. Paste it to a friend.");
      } catch {
        say("Copy this page’s address to share it.");
      }
    });
  }
}

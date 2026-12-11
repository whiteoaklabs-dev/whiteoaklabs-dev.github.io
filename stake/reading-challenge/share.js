const shareButton = document.getElementById("share-plan");
const shareStatus = document.getElementById("share-status");
const planURL = document.querySelector('link[rel="canonical"]').href;

if (navigator.share || navigator.clipboard?.writeText) {
  shareButton.hidden = false;

  shareButton.addEventListener("click", async () => {
    shareStatus.textContent = "";

    if (navigator.share) {
      try {
        await navigator.share({
          title: "7-day reading challenge",
          text: "Want to read 10 pages a day together for a week?",
          url: planURL,
        });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(planURL);
      shareStatus.textContent = "Plan link copied.";
    } catch {
      shareStatus.textContent = "Copy this page’s address to share the plan.";
    }
  });
}

/**
 * Create a bloom component
 * @param {string} template - The ID of the template to clone
 * @param {Object} bloom - The bloom data
 * @returns {DocumentFragment} - The bloom fragment of UI, for items in the Timeline
 * btw a bloom object is composed thus
 * {"id": Number,
 * "sender": username,
 * "content": "string from textarea",
 * "sent_timestamp": "datetime as ISO 8601 formatted string",
 * "rebloom_count": Number, // how many times this bloom has been re-bloomed
 * "rebloomed_by": username | null, // set when this entry is showing up because someone re-bloomed it
 * "rebloomed_timestamp": "datetime as ISO 8601 formatted string" | null}
 *
 */
import {apiService, state} from "../index.mjs";

const createBloom = (template, bloom) => {
  if (!bloom) return;
  const bloomFrag = document.getElementById(template).content.cloneNode(true);
  const bloomParser = new DOMParser();

  const bloomArticle = bloomFrag.querySelector("[data-bloom]");
  const bloomUsername = bloomFrag.querySelector("[data-username]");
  const bloomTime = bloomFrag.querySelector("[data-time]");
  const bloomTimeLink = bloomFrag.querySelector("a:has(> [data-time])");
  const bloomContent = bloomFrag.querySelector("[data-content]");
  const rebloomedByEl = bloomFrag.querySelector("[data-rebloomed-by]");
  const rebloomButton = bloomFrag.querySelector("[data-action='rebloom']");
  const rebloomCountEl = bloomFrag.querySelector("[data-rebloom-count]");

  bloomArticle.setAttribute("data-bloom-id", bloom.id);
  bloomUsername.setAttribute("href", `/profile/${bloom.sender}`);
  bloomUsername.textContent = bloom.sender;
  bloomTime.textContent = _formatTimestamp(bloom.sent_timestamp);
  bloomTimeLink.setAttribute("href", `/bloom/${bloom.id}`);
  bloomContent.replaceChildren(
    ...bloomParser.parseFromString(_formatHashtags(bloom.content), "text/html")
      .body.childNodes
  );

  // Make it obvious in the UI when this bloom is showing up because someone
  // re-bloomed it, distinct from a bloom they wrote themselves - and make
  // clear who originally bloomed it vs who re-bloomed it.
  if (bloom.rebloomed_by) {
    bloomArticle.classList.add("bloom--rebloom");
    rebloomedByEl.hidden = false;
    rebloomedByEl.textContent = `🔁 Rebloomed by ${
      bloom.rebloomed_by
    } · ${_formatTimestamp(bloom.rebloomed_timestamp)}`;
  } else {
    rebloomedByEl.hidden = true;
  }

  // Re-bloom action + count of how many times this bloom has been re-bloomed
  if (rebloomButton) {
    if (state.isLoggedIn) {
      rebloomButton.setAttribute("data-bloom-id", bloom.id);
      rebloomButton.addEventListener("click", handleRebloom);
    } else {
      rebloomButton.hidden = true;
    }
  }

  const rebloomCount = bloom.rebloom_count || 0;
  if (rebloomCountEl) {
    rebloomCountEl.hidden = rebloomCount === 0;
    rebloomCountEl.textContent = `${rebloomCount} rebloom${
      rebloomCount === 1 ? "" : "s"
    }`;
  }

  return bloomFrag;
};

async function handleRebloom(event) {
  const button = event.currentTarget;
  const bloomId = Number(button.getAttribute("data-bloom-id"));
  if (!bloomId) return;

  button.disabled = true;
  try {
    await apiService.rebloomBloom(bloomId);
  } finally {
    button.disabled = false;
  }
}

function _formatHashtags(text) {
  if (!text) return text;
  return text.replace(
    /\B#\w+/g,
    (match) => `<a href="/hashtag/${match.slice(1)}">${match}</a>`
  );
}

function _formatTimestamp(timestamp) {
  if (!timestamp) return "";

  try {
    const date = new Date(timestamp);
    const now = new Date();
    const diffSeconds = Math.floor((now - date) / 1000);

    // Less than a minute
    if (diffSeconds < 60) {
      return `${diffSeconds}s`;
    }

    // Less than an hour
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) {
      return `${diffMinutes}m`;
    }

    // Less than a day
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return `${diffHours}h`;
    }

    // Less than a week
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) {
      return `${diffDays}d`;
    }

    // Format as month and day for older dates
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(date);
  } catch (error) {
    console.error("Failed to format timestamp:", error);
    return "";
  }
}

export { createBloom, handleRebloom };
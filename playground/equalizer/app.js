const DEFAULT_VIDEO_ID = "f_VdmVy7u4s";
const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

const stage = document.getElementById("equalizerStage");
const bars = document.getElementById("equalizerBars");
const status = document.getElementById("playerStatus");
const playerFrame = document.getElementById("youtubePlayer");
const songForm = document.getElementById("songForm");
const songInput = document.getElementById("songInput");
const songError = document.getElementById("songError");
const songLink = document.getElementById("songLink");
const barCount = 19;

let player = null;
let playerReady = false;
let apiFailed = false;
let pendingVideoId = null;
let currentVideoId = DEFAULT_VIDEO_ID;

function createEmbedUrl(videoId) {
  const url = new URL(`https://www.youtube-nocookie.com/embed/${videoId}`);
  url.searchParams.set("enablejsapi", "1");
  url.searchParams.set("rel", "0");
  url.searchParams.set("playsinline", "1");
  if (window.location.origin !== "null") {
    url.searchParams.set("origin", window.location.origin);
  }
  return url.href;
}

function parseVideoId(value) {
  const input = value.trim();
  if (VIDEO_ID_PATTERN.test(input)) return input;
  if (!URL.canParse(input)) return null;

  const url = new URL(input);
  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;

  const path = url.pathname.split("/").filter(Boolean);
  let videoId = null;
  if (host === "youtu.be") {
    videoId = path[0];
  } else if (url.pathname === "/watch") {
    videoId = url.searchParams.get("v");
  } else if (["embed", "shorts", "live"].includes(path[0])) {
    videoId = path[1];
  }

  return VIDEO_ID_PATTERN.test(videoId || "") ? videoId : null;
}

function currentTitle() {
  const title = player?.getVideoData?.()?.title;
  if (title) return title;
  return currentVideoId === DEFAULT_VIDEO_ID ? "Lori by Pahenlo Batti Muni" : "your selected song";
}

function loadSelectedVideo(videoId) {
  currentVideoId = videoId;
  songLink.href = `https://www.youtube.com/watch?v=${videoId}`;
  stage.classList.remove("is-playing");

  if (playerReady && player) {
    status.textContent = "Loading your song…";
    player.loadVideoById(videoId);
  } else if (apiFailed) {
    playerFrame.src = createEmbedUrl(videoId);
    status.textContent = "Your song is loaded. Equalizer sync is unavailable, but you can play it here.";
  } else {
    pendingVideoId = videoId;
    status.textContent = "The player is still starting. Your song will load when it is ready.";
  }
}

songForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const videoId = parseVideoId(songInput.value);
  if (!videoId) {
    songInput.setAttribute("aria-invalid", "true");
    songError.textContent = "Enter a YouTube video link or an 11-character video ID.";
    songInput.focus();
    return;
  }

  songInput.removeAttribute("aria-invalid");
  songError.textContent = "";
  loadSelectedVideo(videoId);
});

songInput.addEventListener("input", () => {
  songInput.removeAttribute("aria-invalid");
  songError.textContent = "";
});

for (let index = 0; index < barCount; index += 1) {
  const bar = document.createElement("span");
  const distanceFromCenter = Math.abs(index - (barCount - 1) / 2) / ((barCount - 1) / 2);
  bar.className = "equalizer-bar";
  bar.style.setProperty("--duration", `${(.65 + Math.random() * .7).toFixed(2)}s`);
  bar.style.setProperty("--delay", `${(Math.random() * .4).toFixed(2)}s`);
  bar.style.setProperty("--low", `${(.16 + Math.random() * .14).toFixed(2)}`);
  bar.style.setProperty("--high", `${(.52 + (1 - distanceFromCenter) * .46).toFixed(2)}`);
  bars.appendChild(bar);
}

function handlePlayerState(event) {
  const playerState = window.YT.PlayerState;
  const playing = event.data === playerState.PLAYING;
  stage.classList.toggle("is-playing", playing);

  if (playing) status.textContent = `Now playing: ${currentTitle()}.`;
  else if (event.data === playerState.PAUSED) status.textContent = "The song is paused.";
  else if (event.data === playerState.ENDED) status.textContent = "The song has finished.";
  else if (event.data === playerState.BUFFERING) status.textContent = "Loading your song…";
  else status.textContent = `Ready to play ${currentTitle()}.`;
}

function connectPlayerApi() {
  if (!window.YT?.Player) return;
  player = new window.YT.Player("youtubePlayer", {
    events: {
      onReady: (event) => {
        player = event.target;
        playerReady = true;
        if (pendingVideoId) {
          loadSelectedVideo(pendingVideoId);
          pendingVideoId = null;
        } else {
          status.textContent = `Ready to play ${currentTitle()}.`;
        }
      },
      onStateChange: handlePlayerState,
      onError: (event) => {
        stage.classList.remove("is-playing");
        status.textContent = `YouTube could not embed that video (error ${event.data}). Try another link or open it on YouTube.`;
      },
    },
  });
}

if (window.YT?.Player) {
  connectPlayerApi();
} else {
  window.onYouTubeIframeAPIReady = connectPlayerApi;
  const api = document.createElement("script");
  api.src = "https://www.youtube.com/iframe_api";
  api.onerror = () => {
    apiFailed = true;
    if (pendingVideoId) {
      playerFrame.src = createEmbedUrl(pendingVideoId);
      pendingVideoId = null;
      status.textContent = "Your song is loaded. Equalizer sync is unavailable, but you can play it here.";
    } else {
      status.textContent = "The player controls could not connect. You can still open the current song on YouTube.";
    }
  };
  document.head.appendChild(api);
}

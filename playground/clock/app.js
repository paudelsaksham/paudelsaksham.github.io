const ticks = document.getElementById("ticks");
const hourHand = document.getElementById("hourHand");
const minuteHand = document.getElementById("minuteHand");
const secondHand = document.getElementById("secondHand");
const digital = document.getElementById("digital");
const dateText = document.getElementById("dateText");
const timezoneSelect = document.getElementById("timezoneSelect");
const placeName = document.getElementById("placeName");
const zoneName = document.getElementById("zoneName");

for (let index = 0; index < 60; index += 1) {
  const tick = document.createElement("span");
  tick.className = `tick${index % 5 === 0 ? " major" : ""}`;
  tick.style.setProperty("--rotation", `${index * 6}deg`);
  ticks.appendChild(tick);
}

let timeFormatter;
let dateFormatter;
let zoneFormatter;
let animationFrame = 0;

function configureTimeZone() {
  const selectedZone = timezoneSelect.value;
  const timeZone = selectedZone === "local"
    ? Intl.DateTimeFormat().resolvedOptions().timeZone
    : selectedZone;

  timeFormatter = new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  dateFormatter = new Intl.DateTimeFormat(undefined, {
    timeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  zoneFormatter = new Intl.DateTimeFormat(undefined, { timeZone, timeZoneName: "short" });
  placeName.textContent = timezoneSelect.selectedOptions[0].textContent;
  zoneName.textContent = `${zoneFormatter.formatToParts(new Date()).find((part) => part.type === "timeZoneName")?.value ?? timeZone} · ${timeZone.replaceAll("_", " ")}`;
  renderClock();
}

function renderClock() {
  const now = new Date();
  const parts = new Map(timeFormatter.formatToParts(now).map((part) => [part.type, part.value]));
  const second = Number(parts.get("second")) + now.getMilliseconds() / 1000;
  const minute = Number(parts.get("minute")) + second / 60;
  const hour = (Number(parts.get("hour")) % 12) + minute / 60;

  secondHand.style.setProperty("--rotation", `${second * 6}deg`);
  minuteHand.style.setProperty("--rotation", `${minute * 6}deg`);
  hourHand.style.setProperty("--rotation", `${hour * 30}deg`);
  digital.textContent = timeFormatter.format(now);
  digital.dateTime = now.toISOString();
  dateText.textContent = dateFormatter.format(now);
}

function animateClock() {
  renderClock();
  animationFrame = requestAnimationFrame(animateClock);
}

function startClock() {
  if (!document.hidden && !animationFrame) animationFrame = requestAnimationFrame(animateClock);
}

function stopClock() {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = 0;
}

timezoneSelect.addEventListener("change", configureTimeZone);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopClock();
  else startClock();
});

configureTimeZone();
startClock();

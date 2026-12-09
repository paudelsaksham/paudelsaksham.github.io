const ticks = document.getElementById("ticks");
const hourHand = document.getElementById("hourHand");
const minuteHand = document.getElementById("minuteHand");
const secondHand = document.getElementById("secondHand");
const digital = document.getElementById("digital");
const dateText = document.getElementById("dateText");

for (let index = 0; index < 60; index += 1) {
  const tick = document.createElement("span");
  tick.className = `tick${index % 5 === 0 ? " major" : ""}`;
  tick.style.setProperty("--rotation", `${index * 6}deg`);
  ticks.appendChild(tick);
}

function updateClock() {
  const now = new Date();
  const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;

  secondHand.style.setProperty("--rotation", `${seconds * 6}deg`);
  minuteHand.style.setProperty("--rotation", `${minutes * 6}deg`);
  hourHand.style.setProperty("--rotation", `${hours * 30}deg`);
  digital.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  dateText.textContent = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

  if (!document.hidden) requestAnimationFrame(updateClock);
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) requestAnimationFrame(updateClock);
});
requestAnimationFrame(updateClock);

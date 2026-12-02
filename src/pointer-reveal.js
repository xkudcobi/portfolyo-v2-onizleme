export function updateRevealOrigin(element, event) {
  const rect = element.getBoundingClientRect();
  const x = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
  const y = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);
  element.style.setProperty("--card-pointer-x", `${x * 100}%`);
  element.style.setProperty("--card-pointer-y", `${y * 100}%`);
  return { x, y };
}



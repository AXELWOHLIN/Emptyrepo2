export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export function generateRoomId(): string {
  return Math.random().toString(36).substring(2, 10);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function getRandomName(): string {
  const adjectives = ['Creative', 'Bold', 'Swift', 'Bright', 'Calm', 'Keen', 'Vivid', 'Noble'];
  const nouns = ['Architect', 'Designer', 'Artist', 'Builder', 'Maker', 'Thinker', 'Planner', 'Visionary'];
  return `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

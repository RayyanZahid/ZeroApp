/**
 * Client-side keyword classifier. Matches common prompts to skeleton tool types
 * WITHOUT an API call. Returns null if no confident match — falls back to Haiku.
 */

interface LocalMatch {
  toolType: string;
  displayTitle: string;
  params: Record<string, unknown>;
}

// keyword → { toolType, title }
const EXACT: Record<string, [string, string]> = {
  "timer": ["timer", "Timer"],
  "stopwatch": ["stopwatch", "Stopwatch"],
  "calculator": ["calculator", "Calculator"],
  "calc": ["calculator", "Calculator"],
  "piano": ["piano", "Piano"],
  "drums": ["drums", "Drums"],
  "drum": ["drums", "Drums"],
  "metronome": ["metronome", "Metronome"],
  "drawing": ["drawing", "Drawing"],
  "draw": ["drawing", "Drawing"],
  "whiteboard": ["whiteboard", "Whiteboard"],
  "notes": ["notes", "Notes"],
  "note": ["notes", "Notes"],
  "todo": ["todo", "To-Do"],
  "todos": ["todo", "To-Do"],
  "kanban": ["kanban", "Kanban"],
  "snake": ["snake", "Snake"],
  "tetris": ["tetris", "Tetris"],
  "2048": ["2048", "2048"],
  "minesweeper": ["minesweeper", "Minesweeper"],
  "tic tac toe": ["tic-tac-toe", "Tic Tac Toe"],
  "tictactoe": ["tic-tac-toe", "Tic Tac Toe"],
  "memory": ["memory-game", "Memory Game"],
  "memory game": ["memory-game", "Memory Game"],
  "dice": ["dice", "Dice"],
  "coin flip": ["coin-flip", "Coin Flip"],
  "coin": ["coin-flip", "Coin Flip"],
  "flip": ["coin-flip", "Coin Flip"],
  "random": ["random-number", "Random Number"],
  "random number": ["random-number", "Random Number"],
  "uuid": ["uuid-generator", "UUID Generator"],
  "password": ["password", "Password Generator"],
  "qr": ["qrcode", "QR Code"],
  "qr code": ["qrcode", "QR Code"],
  "qrcode": ["qrcode", "QR Code"],
  "emoji": ["emoji-picker", "Emoji Picker"],
  "emojis": ["emoji-picker", "Emoji Picker"],
  "color": ["color-picker", "Color Picker"],
  "color picker": ["color-picker", "Color Picker"],
  "palette": ["palette", "Color Palette"],
  "weather": ["weather", "Weather"],
  "countdown": ["countdown", "Countdown"],
  "world clock": ["world-clock", "World Clock"],
  "clock": ["world-clock", "World Clock"],
  "breathing": ["breathing", "Breathing"],
  "breathe": ["breathing", "Breathing"],
  "meditation": ["meditation", "Meditation"],
  "meditate": ["meditation", "Meditation"],
  "focus": ["focus-timer", "Focus Timer"],
  "pomodoro": ["focus-timer", "Focus Timer"],
  "bmi": ["bmi", "BMI Calculator"],
  "tip": ["tip-calculator", "Tip Calculator"],
  "tip calculator": ["tip-calculator", "Tip Calculator"],
  "mortgage": ["mortgage", "Mortgage Calculator"],
  "compound interest": ["compound-interest", "Compound Interest"],
  "scoreboard": ["scoreboard", "Scoreboard"],
  "score": ["scoreboard", "Scoreboard"],
  "vote": ["vote", "Vote"],
  "poll": ["vote", "Poll"],
  "image": ["image-upload", "Image Upload"],
  "upload": ["image-upload", "Image Upload"],
  "photo": ["image-upload", "Image Upload"],
  "picture": ["image-upload", "Image Upload"],
  "resize": ["image-resize", "Image Resize"],
  "crop": ["image-crop", "Image Crop"],
  "filter": ["image-filter", "Image Filter"],
  "filters": ["image-filter", "Image Filters"],
  "brightness": ["image-filter", "Image Filter"],
  "contrast": ["image-filter", "Image Filter"],
  "text on image": ["image-text", "Image Text"],
  "add text": ["image-text", "Image Text"],
  "pixel art": ["pixel-art", "Pixel Art"],
  "pixel": ["pixel-art", "Pixel Art"],
  "regex": ["regex-tester", "Regex Tester"],
  "base64": ["base64", "Base64"],
  "csv": ["csv-viewer", "CSV Viewer"],
  "json": ["json-formatter", "JSON Formatter"],
  "markdown": ["markdown", "Markdown"],
  "md": ["markdown", "Markdown"],
  "html": ["html-preview", "HTML Preview"],
  "diff": ["diff-viewer", "Diff Viewer"],
  "gradient": ["gradient-maker", "Gradient Maker"],
  "box shadow": ["box-shadow", "Box Shadow"],
  "shadow": ["box-shadow", "Box Shadow"],
  "flashcard": ["flashcards", "Flashcards"],
  "flashcards": ["flashcards", "Flashcards"],
  "word count": ["word-counter", "Word Counter"],
  "words": ["word-counter", "Word Counter"],
  "lorem": ["lorem-ipsum", "Lorem Ipsum"],
  "lorem ipsum": ["lorem-ipsum", "Lorem Ipsum"],
  "translator": ["translator", "Translator"],
  "translate": ["translator", "Translator"],
  "unit": ["unit-converter", "Unit Converter"],
  "convert": ["unit-converter", "Unit Converter"],
  "converter": ["unit-converter", "Unit Converter"],
  "currency": ["currency", "Currency Converter"],
  "share": ["share-link", "Share Link"],
};

export function localClassify(prompt: string): LocalMatch | null {
  const p = prompt.toLowerCase().trim();

  // URL detection — instant embed, no API call
  const urlMatch = prompt.trim().match(/^(https?:\/\/[^\s]+)$/i);
  if (urlMatch) {
    const url = urlMatch[1];
    const host = url.replace(/^https?:\/\//, "").split("/")[0];
    return { toolType: "__embed", displayTitle: host, params: { url } };
  }
  // "open <url>" / "go to <url>" / "show <url>"
  const openMatch = prompt.trim().match(/^(?:open|go\s*to|show|visit|browse|load)\s+(https?:\/\/[^\s]+)$/i);
  if (openMatch) {
    const url = openMatch[1];
    const host = url.replace(/^https?:\/\//, "").split("/")[0];
    return { toolType: "__embed", displayTitle: host, params: { url } };
  }
  // Bare domain: "google.com", "news.ycombinator.com"
  const domainMatch = prompt.trim().match(/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(\/[^\s]*)?$/i);
  if (domainMatch) {
    const url = `https://${prompt.trim()}`;
    const host = prompt.trim().split("/")[0];
    return { toolType: "__embed", displayTitle: host, params: { url } };
  }

  // Exact match
  if (EXACT[p]) {
    const [toolType, displayTitle] = EXACT[p];
    return { toolType, displayTitle, params: {} };
  }

  // Partial match: word boundary check, longest keyword wins
  const sorted = Object.entries(EXACT).sort((a, b) => b[0].length - a[0].length);
  for (const [keyword, [toolType, displayTitle]] of sorted) {
    if (keyword.length < 4) continue; // skip short keywords for partial matching
    const re = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (re.test(p)) {
      return { toolType, displayTitle, params: {} };
    }
  }

  // Timer with duration: "5 min timer", "10 minute timer"
  const timerMatch = p.match(/(\d+)\s*(?:min(?:ute)?s?|sec(?:ond)?s?|hr|hour)\s*timer/i);
  if (timerMatch) {
    const n = parseInt(timerMatch[1]);
    const isMin = /min/i.test(timerMatch[0]);
    const seconds = isMin ? n * 60 : n;
    return { toolType: "timer", displayTitle: `${timerMatch[1]} ${isMin ? "Minute" : "Second"} Timer`, params: { seconds, label: `${timerMatch[1]} ${isMin ? "min" : "sec"}` } };
  }

  return null; // no match — fall back to Haiku
}

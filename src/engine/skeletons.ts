// Original 14
import { timerSkeleton } from "@/skeletons/timer";
import { calculatorSkeleton } from "@/skeletons/calculator";
import { weatherSkeleton } from "@/skeletons/weather";
import { currencySkeleton } from "@/skeletons/currency";
import { qrcodeSkeleton } from "@/skeletons/qrcode";
import { passwordSkeleton } from "@/skeletons/password";
import { colorSkeleton } from "@/skeletons/color";
import { chartsSkeleton } from "@/skeletons/charts";
import { soundSkeleton } from "@/skeletons/sound";
import { textToolsSkeleton } from "@/skeletons/text-tools";
import { unitConverterSkeleton } from "@/skeletons/unit-converter";
import { translatorSkeleton } from "@/skeletons/translator";
import { drawingSkeleton } from "@/skeletons/drawing";
import { jsonFormatterSkeleton } from "@/skeletons/json-formatter";

// Image tools
import { imageUploadSkeleton } from "@/skeletons/image-upload";
import { imageResizeSkeleton } from "@/skeletons/image-resize";
import { imageCropSkeleton } from "@/skeletons/image-crop";
import { imageFilterSkeleton } from "@/skeletons/image-filter";
import { imageTextSkeleton } from "@/skeletons/image-text";

// Games
import { snakeSkeleton } from "@/skeletons/snake";
import { tetrisSkeleton } from "@/skeletons/tetris";
import { ticTacToeSkeleton } from "@/skeletons/tic-tac-toe";
import { minesweeperSkeleton } from "@/skeletons/minesweeper";
import { memoryGameSkeleton } from "@/skeletons/memory-game";
import { game2048Skeleton } from "@/skeletons/2048";

// Utilities
import dice from "@/skeletons/dice";
import coinFlip from "@/skeletons/coin-flip";
import randomNumber from "@/skeletons/random-number";
import uuidGenerator from "@/skeletons/uuid-generator";
import loremIpsum from "@/skeletons/lorem-ipsum";
import emojiPicker from "@/skeletons/emoji-picker";
import stopwatch from "@/skeletons/stopwatch";
import worldClock from "@/skeletons/world-clock";
import countdown from "@/skeletons/countdown";

// Productivity
import { notesSkeleton } from "@/skeletons/notes";
import { todoSkeleton } from "@/skeletons/todo";
import { kanbanSkeleton } from "@/skeletons/kanban";
import { wordCounterSkeleton } from "@/skeletons/word-counter";
import { markdownSkeleton } from "@/skeletons/markdown";
import { focusTimerSkeleton } from "@/skeletons/focus-timer";
import { flashcardsSkeleton } from "@/skeletons/flashcards";

// Dev & Data
import { regexTesterSkeleton } from "@/skeletons/regex-tester";
import { base64Skeleton } from "@/skeletons/base64";
import { csvViewerSkeleton } from "@/skeletons/csv-viewer";
import { htmlPreviewSkeleton } from "@/skeletons/html-preview";
import { diffViewerSkeleton } from "@/skeletons/diff-viewer";
import { shareLinkSkeleton } from "@/skeletons/share-link";
import { gradientMakerSkeleton } from "@/skeletons/gradient-maker";
import { boxShadowSkeleton } from "@/skeletons/box-shadow";

// Wellness & Finance
import { breathingSkeleton } from "@/skeletons/breathing";
import { meditationSkeleton } from "@/skeletons/meditation";
import { bmiSkeleton } from "@/skeletons/bmi";
import { tipCalculatorSkeleton } from "@/skeletons/tip-calculator";
import { mortgageSkeleton } from "@/skeletons/mortgage";
import { compoundInterestSkeleton } from "@/skeletons/compound-interest";
import { scoreboardSkeleton } from "@/skeletons/scoreboard";
import { voteSkeleton } from "@/skeletons/vote";

// Creative
import { whiteboard } from "@/skeletons/whiteboard";
import { pixelArt } from "@/skeletons/pixel-art";
import { palette } from "@/skeletons/palette";
import { piano } from "@/skeletons/piano";
import { drums } from "@/skeletons/drums";
import { metronome } from "@/skeletons/metronome";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SkeletonFn = (params: any) => string;

const wrap = (fn: () => string): SkeletonFn => () => fn();

export const skeletonRegistry: Record<string, SkeletonFn> = {
  // Original 14
  timer: timerSkeleton,
  calculator: calculatorSkeleton,
  weather: weatherSkeleton,
  currency: currencySkeleton,
  qrcode: qrcodeSkeleton,
  password: passwordSkeleton,
  "color-picker": colorSkeleton,
  color: colorSkeleton,
  charts: chartsSkeleton,
  sound: soundSkeleton,
  "text-tools": textToolsSkeleton,
  "unit-converter": unitConverterSkeleton,
  translator: translatorSkeleton,
  drawing: drawingSkeleton,
  "json-formatter": jsonFormatterSkeleton,

  // Image tools
  "image-upload": imageUploadSkeleton,
  "image-resize": imageResizeSkeleton,
  "image-crop": imageCropSkeleton,
  "image-filter": imageFilterSkeleton,
  "image-text": imageTextSkeleton,

  // Games
  snake: snakeSkeleton,
  tetris: tetrisSkeleton,
  "tic-tac-toe": ticTacToeSkeleton,
  minesweeper: minesweeperSkeleton,
  "memory-game": memoryGameSkeleton,
  "2048": game2048Skeleton,

  // Utilities
  dice: wrap(dice),
  "coin-flip": wrap(coinFlip),
  "random-number": wrap(randomNumber),
  "uuid-generator": wrap(uuidGenerator),
  "lorem-ipsum": wrap(loremIpsum),
  "emoji-picker": wrap(emojiPicker),
  stopwatch: wrap(stopwatch),
  "world-clock": wrap(worldClock),
  countdown: wrap(countdown),

  // Productivity
  notes: notesSkeleton,
  todo: todoSkeleton,
  kanban: kanbanSkeleton,
  "word-counter": wordCounterSkeleton,
  markdown: markdownSkeleton,
  "focus-timer": focusTimerSkeleton,
  flashcards: flashcardsSkeleton,

  // Dev & Data
  "regex-tester": regexTesterSkeleton,
  base64: base64Skeleton,
  "csv-viewer": csvViewerSkeleton,
  "html-preview": htmlPreviewSkeleton,
  "diff-viewer": diffViewerSkeleton,
  "share-link": shareLinkSkeleton,
  "gradient-maker": gradientMakerSkeleton,
  "box-shadow": boxShadowSkeleton,

  // Wellness & Finance
  breathing: breathingSkeleton,
  meditation: meditationSkeleton,
  bmi: bmiSkeleton,
  "tip-calculator": tipCalculatorSkeleton,
  mortgage: mortgageSkeleton,
  "compound-interest": compoundInterestSkeleton,
  scoreboard: scoreboardSkeleton,
  vote: voteSkeleton,

  // Creative
  whiteboard: wrap(whiteboard),
  "pixel-art": pixelArt,
  palette: palette,
  piano: wrap(piano),
  drums: wrap(drums),
  metronome: metronome,
};

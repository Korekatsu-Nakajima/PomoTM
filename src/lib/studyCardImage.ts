import { STUDY_CARD_FORMATS, type StudyCardFormat, type StudyCardSummary } from "@/lib/studyCard";

export type StudyCardImageMetric = {
  label: string;
  value: string;
  accent: "tomato" | "green" | "amber" | "violet";
};

export type StudyCardImageCopy = {
  title: string;
  period: string;
  generatedOn: string;
  weeklyProgress: string;
  noFocusActivity: string;
  footerTagline: string;
  dayLabels: string[];
};

export type StudyCardImageInput = {
  format: StudyCardFormat;
  summary: StudyCardSummary;
  metrics: StudyCardImageMetric[];
  copy: StudyCardImageCopy;
  logoUrl?: string;
};

const FONT_FAMILY = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans JP", sans-serif';

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.lineTo(x + width - safeRadius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  context.lineTo(x + width, y + height - safeRadius);
  context.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
  context.lineTo(x + safeRadius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
  context.lineTo(x, y + safeRadius);
  context.quadraticCurveTo(x, y, x + safeRadius, y);
  context.closePath();
}

function fitText(
  context: CanvasRenderingContext2D,
  text: string,
  maximumWidth: number,
  startingSize: number,
  minimumSize: number,
  weight = 800,
): number {
  let size = startingSize;
  while (size > minimumSize) {
    context.font = `${weight} ${size}px ${FONT_FAMILY}`;
    if (context.measureText(text).width <= maximumWidth) return size;
    size -= 2;
  }
  return minimumSize;
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Study card logo could not be loaded."));
    image.src = source;
  });
}

function drawTomatoDecoration(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number,
): void {
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = "#ff5b3d";
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#28d96f";
  for (let index = 0; index < 5; index += 1) {
    const angle = index * Math.PI * 0.4 - Math.PI / 2;
    context.beginPath();
    context.ellipse(
      x + Math.cos(angle) * radius * 0.62,
      y - radius * 0.78 + Math.sin(angle) * radius * 0.22,
      radius * 0.38,
      radius * 0.16,
      angle,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.restore();
}

function drawMetric(
  context: CanvasRenderingContext2D,
  metric: StudyCardImageMetric,
  x: number,
  y: number,
  width: number,
  height: number,
  scale: number,
): void {
  const colors = {
    tomato: ["#fff2ed", "#e84a2f"],
    green: ["#edfdf4", "#168a4b"],
    amber: ["#fff8df", "#a66700"],
    violet: ["#f6f0ff", "#7743b5"],
  } as const;
  const [background, accent] = colors[metric.accent];
  context.save();
  context.shadowColor = "rgba(52, 39, 28, 0.08)";
  context.shadowBlur = 24 * scale;
  context.shadowOffsetY = 8 * scale;
  context.fillStyle = background;
  roundedRect(context, x, y, width, height, 30 * scale);
  context.fill();
  context.restore();

  context.fillStyle = accent;
  roundedRect(context, x + 28 * scale, y + 28 * scale, 54 * scale, 10 * scale, 5 * scale);
  context.fill();

  context.fillStyle = "#5e554f";
  const labelSize = fitText(context, metric.label, width - 56 * scale, 25 * scale, 18 * scale, 800);
  context.font = `800 ${labelSize}px ${FONT_FAMILY}`;
  context.fillText(metric.label, x + 28 * scale, y + 78 * scale);

  context.fillStyle = "#201c19";
  const valueSize = fitText(context, metric.value, width - 56 * scale, 53 * scale, 34 * scale, 900);
  context.font = `900 ${valueSize}px ${FONT_FAMILY}`;
  context.fillText(metric.value, x + 28 * scale, y + height - 35 * scale);
}

export async function renderStudyCardImage(input: StudyCardImageInput): Promise<HTMLCanvasElement> {
  const dimensions = STUDY_CARD_FORMATS[input.format];
  const canvas = document.createElement("canvas");
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available.");

  await document.fonts?.ready;
  const logo = await loadImage(input.logoUrl ?? "/icons/192TMicon.png");
  const width = dimensions.width;
  const height = dimensions.height;
  const scale = width / 1200;
  const margin = (input.format === "story" ? 64 : 72) * scale;
  const isStory = input.format === "story";
  const isSquare = input.format === "square";

  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#fffaf3");
  background.addColorStop(0.52, "#fff5ec");
  background.addColorStop(1, "#f0fff4");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(255, 91, 61, 0.08)";
  context.beginPath();
  context.arc(width * 0.9, height * 0.08, width * 0.22, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(40, 217, 111, 0.08)";
  context.beginPath();
  context.arc(width * 0.05, height * 0.87, width * 0.28, 0, Math.PI * 2);
  context.fill();
  drawTomatoDecoration(context, width - margin * 0.55, height * 0.47, 34 * scale, 0.16);
  drawTomatoDecoration(context, margin * 0.55, height * 0.7, 24 * scale, 0.12);

  const logoSize = (isStory ? 138 : 116) * scale;
  context.save();
  context.shadowColor = "rgba(40, 28, 20, 0.12)";
  context.shadowBlur = 24 * scale;
  context.fillStyle = "rgba(255, 255, 255, 0.94)";
  roundedRect(context, margin, margin, logoSize, logoSize, 34 * scale);
  context.fill();
  context.restore();
  context.drawImage(logo, margin + 15 * scale, margin + 15 * scale, logoSize - 30 * scale, logoSize - 30 * scale);

  context.fillStyle = "#e84a2f";
  context.font = `900 ${28 * scale}px ${FONT_FAMILY}`;
  context.fillText("PomoTM", margin + logoSize + 28 * scale, margin + 42 * scale);
  context.fillStyle = "#201c19";
  const titleSize = fitText(
    context,
    input.copy.title,
    width - margin * 2 - logoSize - 28 * scale,
    (isStory ? 52 : 46) * scale,
    30 * scale,
    900,
  );
  context.font = `900 ${titleSize}px ${FONT_FAMILY}`;
  context.fillText(input.copy.title, margin + logoSize + 28 * scale, margin + 102 * scale);

  const periodY = margin + logoSize + (isStory ? 62 : 42) * scale;
  context.fillStyle = "#ffffff";
  roundedRect(context, margin, periodY, width - margin * 2, (isStory ? 112 : 92) * scale, 26 * scale);
  context.fill();
  context.fillStyle = "#e84a2f";
  context.font = `800 ${(isStory ? 27 : 24) * scale}px ${FONT_FAMILY}`;
  context.fillText(input.copy.period, margin + 30 * scale, periodY + 40 * scale);
  context.fillStyle = "#756b63";
  context.font = `700 ${(isStory ? 23 : 20) * scale}px ${FONT_FAMILY}`;
  context.fillText(input.copy.generatedOn, margin + 30 * scale, periodY + (isStory ? 81 : 68) * scale);

  const metricStartY = periodY + (isStory ? 156 : 128) * scale;
  const metricGap = 20 * scale;
  const metricCount = Math.max(1, input.metrics.length);
  const metricColumns = isStory || metricCount === 1 ? 1 : 2;
  const metricRows = Math.ceil(metricCount / metricColumns);
  const metricWidth = (width - margin * 2 - metricGap * (metricColumns - 1)) / metricColumns;
  const metricHeight = (isStory ? 165 : isSquare ? 185 : 210) * scale;
  input.metrics.forEach((metric, index) => {
    const column = index % metricColumns;
    const row = Math.floor(index / metricColumns);
    drawMetric(
      context,
      metric,
      margin + column * (metricWidth + metricGap),
      metricStartY + row * (metricHeight + metricGap),
      metricWidth,
      metricHeight,
      scale,
    );
  });

  const metricsBottom = metricStartY + metricRows * metricHeight + (metricRows - 1) * metricGap;
  const progressHeight = (isStory ? 330 : isSquare ? 245 : 280) * scale;
  const desiredProgressY = isStory
    ? height * 0.64
    : isSquare
      ? metricsBottom + 46 * scale
      : height * 0.67;
  const progressY = Math.min(
    height - margin - progressHeight - 78 * scale,
    Math.max(metricsBottom + (isStory ? 74 : 46) * scale, desiredProgressY),
  );
  context.fillStyle = "rgba(255, 255, 255, 0.9)";
  roundedRect(context, margin, progressY, width - margin * 2, progressHeight, 34 * scale);
  context.fill();
  context.fillStyle = "#201c19";
  context.font = `900 ${(isStory ? 31 : 27) * scale}px ${FONT_FAMILY}`;
  context.fillText(input.copy.weeklyProgress, margin + 34 * scale, progressY + 50 * scale);

  const maximum = Math.max(1, ...input.summary.days.map((day) => day.focusSeconds));
  const chartLeft = margin + 34 * scale;
  const chartWidth = width - margin * 2 - 68 * scale;
  const chartTop = progressY + (isStory ? 92 : 78) * scale;
  const chartBottom = progressY + progressHeight - 44 * scale;
  const slotWidth = chartWidth / 7;
  input.summary.days.forEach((day, index) => {
    const barWidth = slotWidth * 0.54;
    const barMaximumHeight = chartBottom - chartTop - 34 * scale;
    const barHeight = day.focusSeconds > 0
      ? Math.max(12 * scale, day.focusSeconds / maximum * barMaximumHeight)
      : 4 * scale;
    const x = chartLeft + index * slotWidth + (slotWidth - barWidth) / 2;
    const y = chartBottom - 26 * scale - barHeight;
    context.fillStyle = day.focusSeconds > 0 ? "#ff5b3d" : "#e8ddd4";
    roundedRect(context, x, y, barWidth, barHeight, barWidth / 2);
    context.fill();
    context.fillStyle = "#756b63";
    context.font = `800 ${18 * scale}px ${FONT_FAMILY}`;
    context.textAlign = "center";
    context.fillText(input.copy.dayLabels[index] ?? "", x + barWidth / 2, chartBottom);
  });
  context.textAlign = "start";
  if (input.summary.completedFocusSessions === 0) {
    context.fillStyle = "#756b63";
    const emptySize = fitText(context, input.copy.noFocusActivity, chartWidth, 21 * scale, 16 * scale, 700);
    context.font = `700 ${emptySize}px ${FONT_FAMILY}`;
    context.textAlign = "center";
    context.fillText(input.copy.noFocusActivity, width / 2, progressY + progressHeight / 2 + 18 * scale);
    context.textAlign = "start";
  }

  context.fillStyle = "#e84a2f";
  context.font = `900 ${24 * scale}px ${FONT_FAMILY}`;
  context.fillText("pomotm.com", margin, height - margin * 0.55);
  context.fillStyle = "#756b63";
  context.font = `700 ${18 * scale}px ${FONT_FAMILY}`;
  context.textAlign = "right";
  context.fillText(input.copy.footerTagline, width - margin, height - margin * 0.55);
  context.textAlign = "start";

  return canvas;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Study card PNG could not be created."));
    }, "image/png");
  });
}

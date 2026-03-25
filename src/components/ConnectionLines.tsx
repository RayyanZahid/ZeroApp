"use client";

interface Tool {
  id: string;
  parentToolId?: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  lifecycle: string;
}

export default function ConnectionLines({
  tools,
  selectedToolId,
}: {
  tools: Record<string, Tool>;
  selectedToolId: string | null;
}) {
  const toolList = Object.values(tools).filter((t) => t.lifecycle !== "closing");
  const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];

  for (const tool of toolList) {
    if (!tool.parentToolId) continue;
    const parent = tools[tool.parentToolId];
    if (!parent || parent.lifecycle === "closing") continue;

    // Only show lines when a connected tool is selected
    const isRelevant =
      selectedToolId === tool.id || selectedToolId === tool.parentToolId;
    if (!isRelevant) continue;

    const x1 = parent.position.x + parent.size.width / 2;
    const y1 = parent.position.y + parent.size.height / 2;
    const x2 = tool.position.x + tool.size.width / 2;
    const y2 = tool.position.y + tool.size.height / 2;

    lines.push({ x1, y1, x2, y2 });
  }

  if (lines.length === 0) return null;

  return (
    <svg
      className="fixed inset-0 w-full h-full pointer-events-none z-[1]"
      xmlns="http://www.w3.org/2000/svg"
    >
      {lines.map((line, i) => {
        // Curved line using quadratic bezier
        const mx = (line.x1 + line.x2) / 2;
        const my = (line.y1 + line.y2) / 2 - 30;
        return (
          <path
            key={i}
            d={`M ${line.x1} ${line.y1} Q ${mx} ${my} ${line.x2} ${line.y2}`}
            fill="none"
            stroke="rgba(99,102,241,0.15)"
            strokeWidth="1"
            strokeDasharray="6 4"
          />
        );
      })}
    </svg>
  );
}

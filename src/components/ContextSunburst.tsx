"use client";

import { useEffect, useRef, useState } from "react";
import {
  partition as d3Partition,
  select,
  arc as d3Arc,
  interpolate,
  scaleLinear,
  type HierarchyRectangularNode,
} from "d3";
import type { MojoState } from "@/lib/mojo";
import {
  mojoToSunburst,
  getNodeColor,
  getNodeOpacity,
  type SunburstNode,
} from "@/lib/viz-utils";

/**
 * Props for ContextSunburst — accepts the same MojoState interface as ContextTreemap.
 * Renders a zoomable D3 sunburst with up to 3 rings: Mocho / Vault / Activity.
 */
export interface ContextSunburstProps {
  state: MojoState;
  className?: string;
}

type ArcNode = HierarchyRectangularNode<SunburstNode>;

export default function ContextSunburst({ state, className }: ContextSunburstProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 600, height: 400 });

  // Store previous arc positions for transition tweening
  const prevArcsRef = useRef<Map<string, { x0: number; x1: number; y0: number; y1: number }>>(new Map());
  // Current zoom focus node
  const focusRef = useRef<ArcNode | null>(null);

  // ── ResizeObserver (RAF-debounced, mirrors ContextTreemap) ──
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    let rafId = 0;
    const ro = new ResizeObserver((entries) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const { width, height } = entries[0].contentRect;
        if (width > 0 && height > 0) {
          setDims({ width: Math.floor(width), height: Math.floor(height) });
        }
      });
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const isEmpty = state.state.length === 0 && state.vault.length === 0;

  // ── Main D3 render ──
  useEffect(() => {
    const svg = svgRef.current;
    const tooltip = tooltipRef.current;
    if (!svg || !tooltip || isEmpty) return;

    const { width, height } = dims;
    const radius = Math.min(width, height) / 2;

    const h = mojoToSunburst(state);
    const layout = d3Partition<SunburstNode>().size([2 * Math.PI, radius]);
    layout(h);
    const root = h as ArcNode;

    // Initialize focus to root if not set or if root changed
    if (!focusRef.current) {
      focusRef.current = root;
    }

    const focus = focusRef.current;

    // Scales for zoom — remap angles and radii relative to focused node
    const xScale = scaleLinear()
      .domain([focus.x0, focus.x1])
      .range([0, 2 * Math.PI]);

    const yScale = scaleLinear()
      .domain([focus.y0, radius])
      .range([focus.y0 === 0 ? 0 : 40, radius]);

    const arcGenerator = d3Arc<{ x0: number; x1: number; y0: number; y1: number }>()
      .startAngle((d) => Math.max(0, Math.min(2 * Math.PI, xScale(d.x0))))
      .endAngle((d) => Math.max(0, Math.min(2 * Math.PI, xScale(d.x1))))
      .innerRadius((d) => Math.max(0, yScale(d.y0)))
      .outerRadius((d) => Math.max(0, yScale(d.y1)));

    const svgSel = select(svg);
    let g = svgSel.select<SVGGElement>("g.sunburst-root");
    if (g.empty()) {
      g = svgSel.append("g").attr("class", "sunburst-root");
    }
    g.attr("transform", `translate(${width / 2},${height / 2})`);

    const descendants = root.descendants();
    const prevArcs = prevArcsRef.current;

    function nodePath(d: ArcNode): string {
      return d.ancestors().reverse().map((n) => n.data.name).join("/");
    }

    // Determine visibility: node is visible if it's an ancestor of focus or a descendant
    function isVisible(d: ArcNode): boolean {
      return d.y1 <= radius && d.x0 < focus.x1 && d.x1 > focus.x0;
    }

    // Data join on arc paths
    const paths = g
      .selectAll<SVGPathElement, ArcNode>("path.arc")
      .data(
        descendants.filter((d) => d.depth > 0),
        (d) => nodePath(d)
      );

    // Exit
    paths.exit().transition().duration(400).style("opacity", 0).remove();

    // Enter
    const enter = paths
      .enter()
      .append("path")
      .attr("class", "arc")
      .style("cursor", "pointer")
      .attr("d", (d) => arcGenerator({ x0: d.x0, x1: d.x1, y0: d.y0, y1: d.y1 }) || "")
      .style("opacity", 0);

    // Merge + transition
    const merged = enter.merge(paths);

    merged
      .attr("fill", (d) => getNodeColor(d.data.layer))
      .attr("fill-opacity", (d) => {
        const layer = d.data.layer;
        if (layer === "activity") return 0.6;
        return getNodeOpacity("normal");
      })
      .attr("stroke", "rgba(10,10,10,0.6)")
      .attr("stroke-width", 0.5)
      .transition()
      .duration(600)
      .style("opacity", (d) => (isVisible(d) ? 1 : 0))
      .attrTween("d", function (d) {
        const key = nodePath(d);
        const prev = prevArcs.get(key) || { x0: d.x0, x1: d.x1, y0: d.y0, y1: d.y1 };
        const target = { x0: d.x0, x1: d.x1, y0: d.y0, y1: d.y1 };
        const i = interpolate(prev, target);
        return (t: number) => arcGenerator(i(t)) || "";
      });

    // Store current positions for next transition
    const nextArcs = new Map<string, { x0: number; x1: number; y0: number; y1: number }>();
    descendants.forEach((d) => {
      nextArcs.set(nodePath(d), { x0: d.x0, x1: d.x1, y0: d.y0, y1: d.y1 });
    });
    prevArcsRef.current = nextArcs;

    // Center label
    let centerText = g.select<SVGTextElement>("text.center-label");
    if (centerText.empty()) {
      centerText = g
        .append("text")
        .attr("class", "center-label")
        .attr("text-anchor", "middle")
        .attr("dy", "0.35em")
        .attr("fill", "#fafafa")
        .attr("font-size", 13)
        .attr("font-weight", 500)
        .attr("pointer-events", "none");
    }
    centerText.text(focus.data.name);

    // Center click zone (invisible circle for zoom-out)
    let centerCircle = g.select<SVGCircleElement>("circle.center-click");
    if (centerCircle.empty()) {
      centerCircle = g
        .append("circle")
        .attr("class", "center-click")
        .attr("fill", "transparent")
        .style("cursor", "pointer");
    }
    centerCircle.attr("r", focus.y0 === 0 ? 30 : yScale(focus.y0));

    // Click handlers
    merged.on("click", (_event, d) => {
      if (d.children && d.children.length > 0) {
        focusRef.current = d;
        // Re-trigger render by dispatching a resize (hacky but avoids extra state)
        setDims((prev) => ({ ...prev }));
      }
    });

    centerCircle.on("click", () => {
      const current = focusRef.current;
      if (current && current.parent) {
        focusRef.current = current.parent as ArcNode;
      } else {
        focusRef.current = root;
      }
      setDims((prev) => ({ ...prev }));
    });

    // Tooltip handlers
    merged
      .on("mouseenter", (_event, d) => {
        const layerLabel = d.data.layer === "mocho" ? "Mocho" : d.data.layer === "vault" ? "Vault" : "Activity";
        tooltip.innerHTML =
          `<strong>${d.data.name}</strong><br/>` +
          `<span style="opacity:0.6">${layerLabel}</span>` +
          (d.data.type ? `<br/><span style="opacity:0.6">Type: ${d.data.type}</span>` : "");
        tooltip.style.opacity = "1";
      })
      .on("mousemove", (event) => {
        const wrapper = wrapperRef.current;
        if (!wrapper) return;
        const rect = wrapper.getBoundingClientRect();
        let x = event.clientX - rect.left + 12;
        let y = event.clientY - rect.top + 12;
        const tw = tooltip.offsetWidth;
        const th = tooltip.offsetHeight;
        if (x + tw > dims.width) x = x - tw - 24;
        if (y + th > dims.height) y = y - th - 24;
        tooltip.style.left = `${x}px`;
        tooltip.style.top = `${y}px`;
      })
      .on("mouseleave", () => {
        tooltip.style.opacity = "0";
      });

    return () => {
      merged
        .on("click", null)
        .on("mouseenter", null)
        .on("mousemove", null)
        .on("mouseleave", null);
      centerCircle.on("click", null);
      merged.interrupt();
      paths.exit().interrupt();
    };
  }, [state, dims, isEmpty]);

  if (isEmpty) {
    return (
      <div
        ref={wrapperRef}
        className={className}
        style={{ width: "100%", minHeight: 300, display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        <span className="text-zinc-500 text-sm">No context data yet</span>
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className={className}
      style={{ width: "100%", minHeight: 300, position: "relative" }}
    >
      <svg
        ref={svgRef}
        width={dims.width}
        height={dims.height}
        style={{ display: "block" }}
      />

      {/* tooltip */}
      <div
        ref={tooltipRef}
        style={{
          position: "absolute",
          opacity: 0,
          pointerEvents: "none",
          background: "rgba(10,10,10,0.95)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 8,
          padding: "8px 12px",
          fontSize: 12,
          color: "#fafafa",
          maxWidth: 220,
          zIndex: 50,
          transition: "opacity 150ms",
        }}
      />
    </div>
  );
}

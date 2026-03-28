"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  treemap as d3Treemap,
  select,
  type HierarchyRectangularNode,
} from "d3";
import type { MojoState } from "@/lib/mojo";
import {
  mojoToTreemap,
  getNodeColor,
  getNodeOpacity,
  type TreemapNode,
} from "@/lib/viz-utils";

export interface ContextTreemapProps {
  state: MojoState;
  className?: string;
}

export default function ContextTreemap({ state, className }: ContextTreemapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 600, height: 400 });
  const [zoomCategory, setZoomCategory] = useState<string | null>(null);

  // ── ResizeObserver ────────────────────────────────────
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

  // ── Compute D3 treemap layout ─────────────────────────
  const rootLayout = useMemo(() => {
    const h = mojoToTreemap(state);
    const layout = d3Treemap<TreemapNode>()
      .size([dims.width, dims.height])
      .padding(2)
      .round(true);
    layout(h);
    return h as HierarchyRectangularNode<TreemapNode>;
  }, [state, dims.width, dims.height]);

  const isEmpty = state.state.length === 0 && state.vault.length === 0;

  // ── Breadcrumb click handler ──────────────────────────
  const handleBreadcrumbRoot = useCallback(() => setZoomCategory(null), []);

  // ── Main D3 render ────────────────────────────────────
  useEffect(() => {
    const svg = svgRef.current;
    const tooltip = tooltipRef.current;
    if (!svg || !tooltip || isEmpty) return;

    const root = rootLayout;
    if (!root.children || root.children.length === 0) return;

    // Determine visible nodes based on zoom state
    let nodes: HierarchyRectangularNode<TreemapNode>[];
    let parentNode: HierarchyRectangularNode<TreemapNode>;

    if (zoomCategory === null) {
      // Root level: show categories
      nodes = root.children as HierarchyRectangularNode<TreemapNode>[];
      parentNode = root;
    } else {
      const catNode = root.children.find(
        (c) => c.data.name === zoomCategory
      ) as HierarchyRectangularNode<TreemapNode> | undefined;
      if (!catNode || !catNode.children || catNode.children.length === 0) {
        // Category has no children — reset to root
        setZoomCategory(null);
        return;
      }
      parentNode = catNode;
      // Re-layout children to fill full SVG area
      const layout = d3Treemap<TreemapNode>()
        .size([dims.width, dims.height])
        .padding(2)
        .round(true);
      const subHierarchy = mojoToTreemap(state);
      layout(subHierarchy as HierarchyRectangularNode<TreemapNode>);
      const updatedCat = (subHierarchy as HierarchyRectangularNode<TreemapNode>).children?.find(
        (c) => c.data.name === zoomCategory
      );
      if (!updatedCat?.children) {
        setZoomCategory(null);
        return;
      }
      // Scale children to fill full viewport
      const px = updatedCat.x0!;
      const py = updatedCat.y0!;
      const pw = updatedCat.x1! - updatedCat.x0!;
      const ph = updatedCat.y1! - updatedCat.y0!;
      const sx = pw > 0 ? dims.width / pw : 1;
      const sy = ph > 0 ? dims.height / ph : 1;
      nodes = updatedCat.children.map((child) => {
        const c = child as HierarchyRectangularNode<TreemapNode>;
        return {
          ...c,
          x0: (c.x0! - px) * sx,
          y0: (c.y0! - py) * sy,
          x1: (c.x1! - px) * sx,
          y1: (c.y1! - py) * sy,
        } as HierarchyRectangularNode<TreemapNode>;
      });
    }

    const svgSel = select(svg);

    // Data join
    const groups = svgSel
      .selectAll<SVGGElement, HierarchyRectangularNode<TreemapNode>>("g.cell")
      .data(nodes, (d) => d.data.name + "|" + d.data.category);

    // Exit
    groups
      .exit()
      .transition()
      .duration(400)
      .style("opacity", 0)
      .remove();

    // Enter
    const enter = groups.enter().append("g").attr("class", "cell").style("opacity", 0);

    enter.append("rect");
    enter.append("text");

    // Merge enter + update
    const merged = enter.merge(groups);

    merged
      .transition()
      .duration(400)
      .style("opacity", 1)
      .attr("transform", (d) => `translate(${d.x0},${d.y0})`);

    // Rects
    merged
      .select<SVGRectElement>("rect")
      .attr("rx", 4)
      .attr("ry", 4)
      .style("cursor", (d) =>
        d.children && d.children.length > 0 ? "pointer" : "default"
      )
      .transition()
      .duration(400)
      .attr("width", (d) => Math.max(0, d.x1! - d.x0!))
      .attr("height", (d) => Math.max(0, d.y1! - d.y0!))
      .attr("fill", (d) => getNodeColor(d.data.layer))
      .attr("opacity", (d) =>
        getNodeOpacity(
          (d.data.importance as "critical" | "high" | "normal") ||
          (d.data.confidence as "high" | "medium" | "low") ||
          "normal"
        )
      );

    // Text labels
    merged
      .select<SVGTextElement>("text")
      .attr("x", 6)
      .attr("y", 16)
      .attr("fill", "#fafafa")
      .attr("font-size", 11)
      .attr("pointer-events", "none")
      .text((d) => d.data.name)
      .each(function (d) {
        const w = d.x1! - d.x0!;
        const h = d.y1! - d.y0!;
        select(this).attr("visibility", w < 60 || h < 24 ? "hidden" : "visible");
      });

    // Click handler (drill-down)
    merged.on("click", (_event, d) => {
      if (d.children && d.children.length > 0) {
        setZoomCategory(d.data.name);
      }
    });

    // Tooltip handlers
    merged
      .on("mouseenter", (event, d) => {
        const levelLabel = d.data.confidence
          ? `Confidence: ${d.data.confidence}`
          : `Importance: ${d.data.importance}`;
        tooltip.innerHTML =
          `<strong>${d.data.name}</strong><br/>` +
          `<span style="opacity:0.6">${d.data.category} &middot; ${d.data.layer}</span><br/>` +
          `<span style="opacity:0.6">${levelLabel}</span>`;
        tooltip.style.opacity = "1";
      })
      .on("mousemove", (event) => {
        const wrapper = wrapperRef.current;
        if (!wrapper) return;
        const rect = wrapper.getBoundingClientRect();
        let x = event.clientX - rect.left + 12;
        let y = event.clientY - rect.top + 12;
        // Clamp to container bounds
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

    // Cleanup: remove D3 event listeners and interrupt transitions
    return () => {
      merged
        .on("click", null)
        .on("mouseenter", null)
        .on("mousemove", null)
        .on("mouseleave", null);
      merged.interrupt();
      groups.exit().interrupt();
    };
  }, [rootLayout, zoomCategory, isEmpty, dims.width, dims.height, state]);

  // ── Empty state ───────────────────────────────────────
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
      {/* breadcrumb navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 mb-2 text-sm">
        <button
          onClick={handleBreadcrumbRoot}
          className={`${
            zoomCategory === null
              ? "text-zinc-300 cursor-default"
              : "text-zinc-400 hover:text-white cursor-pointer"
          } transition-colors`}
          disabled={zoomCategory === null}
        >
          Context
        </button>
        {zoomCategory !== null && (
          <>
            <span className="text-zinc-600">/</span>
            <span className="text-zinc-300">{zoomCategory}</span>
          </>
        )}
      </nav>

      <svg
        ref={svgRef}
        width={dims.width}
        height={dims.height - 28}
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

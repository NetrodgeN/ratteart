"use client";

import { useId } from "react";
import { BLOCK_LAYOUT_IDS, BLOCK_LAYOUTS, blockGrid, type BlockLayout } from "@/lib/mosaicBlocks";
import "./LayoutPicker.css";

/** Выбор раскладки блока по картинкам-схемам и отражение несимметричной */
export default function LayoutPicker({
  layout,
  mirrored,
  onLayout,
  onMirror,
}: {
  layout: BlockLayout;
  mirrored: boolean;
  onLayout: (layout: BlockLayout) => void;
  onMirror: (mirrored: boolean) => void;
}) {
  const name = useId();
  return (
    <fieldset className="layout-picker">
      <legend>Раскладка</legend>
      <div className="layout-picker-options">
        {BLOCK_LAYOUT_IDS.map((id) => {
          const grid = blockGrid(id, mirrored);
          return (
            <label
              key={id}
              className="layout-picker-option"
              title={BLOCK_LAYOUTS[id].label}>
              <input
                type="radio"
                name={name}
                aria-label={BLOCK_LAYOUTS[id].label}
                checked={id === layout}
                onChange={() => onLayout(id)}
              />
              <span
                className="layout-picker-scheme"
                style={grid.style}>
                {grid.tiles.map(({ area, ratio }) => (
                  <span
                    key={area}
                    style={{ gridArea: area, aspectRatio: grid.fixedRows ? undefined : ratio }}
                  />
                ))}
              </span>
            </label>
          );
        })}
      </div>
      {blockGrid(layout).mirrorable && (
        <label className="layout-picker-mirror">
          <input
            type="checkbox"
            checked={mirrored}
            onChange={(event) => onMirror(event.target.checked)}
          />
          Отразить зеркально
        </label>
      )}
    </fieldset>
  );
}

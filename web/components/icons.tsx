// Line icons from the prototype: 24px grid, round caps, currentColor.
type IconProps = { size?: number; stroke?: number };

const make = (d: string, defSize = 14, defStroke = 1.4) =>
  function Icon({ size = defSize, stroke = defStroke }: IconProps) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true" focusable="false">
        <path d={d} stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  };

export const ChevronLeft = make("M14 6l-6 6 6 6");
export const ChevronRight = make("M10 6l6 6-6 6");
export const ArrowRight = make("M5 12h14M13 6l6 6-6 6");
export const ExternalLink = make("M14 5h5v5M19 5l-8 8M17 14v5H5V7h5", 12);
export const Calendar = make("M5 6h14v13H5zM5 10h14M9 4v4M15 4v4", 12);
export const Copy = make("M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2", 12);
export const Pen = make("M14 7l3 3M4 20l4-1L19 8l-3-3L5 16l-1 4z", 12);
export const Trash = make("M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13M10 11v6M14 11v6", 18);
export const ArrowUp = make("M12 19V5M6 11l6-6 6 6", 18, 1.6);
export const ArrowDown = make("M12 5v14M6 13l6 6 6-6", 18, 1.6);
export const Plus = make("M12 5v14M5 12h14", 20);
export const Check = make("M5 12.5l4.5 4.5L19 7", 20, 1.6);
export const Wine = make("M12 11.5a3.5 3.5 0 0 0 3.5-3.5L16 3H8l.5 5a3.5 3.5 0 0 0 3.5 3.5zm0 0V20M8 21h8", 20, 2);
export const Close = make("M6 6l12 12M18 6L6 18", 16, 1.6);
export const Star = make("M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z", 16);
export const Share = make("M12 15V4M8 8l4-4 4 4M7 11H6v9h12v-9h-1", 14, 1.6);

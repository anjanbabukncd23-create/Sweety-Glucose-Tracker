import React from "react";

const paths = {
  drop: "M12 2C9 7 4 11 4 15a8 8 0 0 0 16 0c0-4-5-8-8-13Z M8 15a4 4 0 0 0 4 4",
  book: "M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15",
  chart: "M3 3v17h18 M7 15l4-5 4 2 5-7",
  logout: "M9 4H4v16h5 M8 12h13m-5-5 5 5-5 5",
  sun: "M3 18h18 M6 15a6 6 0 0 1 12 0 M12 3v4 M3 7l3 3 M21 7l-3 3",
  cup: "M3 8h13v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z M16 9h2a3 3 0 0 1 0 6h-2 M7 3v2m5-2v2",
  lunch: "M4 3v6a3 3 0 0 0 6 0V3 M7 3v18 M18 21V3q-5 4-4 10h4",
  moon: "M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Z",
  up: "M5 17 17 5 M7 5h10v10",
  down: "m5 7 12 12 M7 19h10V9",
  avg: "M2 13h5l3-7 4 12 3-6h5",
  count: "M9 3 7 21 M17 3l-2 18 M3 9h18 M2 15h18",
  edit: "m4 16 11-11 4 4L8 20l-5 1z M13 7l4 4",
  trash: "M3 6h18 M8 6V3h8v3 M6 6l1 15h10l1-15 M10 10v7m4-7v7",
  plus: "M12 5v14 M5 12h14",
};
export function Icon({ name }) {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Brand() {
  return (
    <div className="brand">
      <i>
        <Icon name="drop" />
      </i>
      Sweety
    </div>
  );
}

export const slotIcons = ["sun", "cup", "lunch", "moon"];

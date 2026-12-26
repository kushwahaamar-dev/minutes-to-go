export interface SharePicture {
  /** The map as it is now, drawn at this size. */
  map(width: number, height: number): HTMLCanvasElement;
  city: string;
  /** Said as the page says it: "23:00" or "11 pm", and the figures. */
  time: string;
  open: string;
  listed: string;
  /** 0 in day, 1 in night. */
  dark: number;
}

export interface ShareProps {
  picture: SharePicture | null;
  /** The address of this view, without any position that was not chosen on the map. */
  link: string;
}

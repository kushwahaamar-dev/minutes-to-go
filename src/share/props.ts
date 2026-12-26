export interface Size {
  width: number;
  height: number;
}

export const WIDE: Size = { width: 1200, height: 630 };
export const TALL: Size = { width: 1080, height: 1350 };

/** A picture the page can draw at either size, and what to call it. */
export interface SharePicture {
  draw(size: Size): HTMLCanvasElement;
  /** The file name, without the ending. */
  name: string;
  /** Said by the share sheet of a phone. */
  title: string;
}

export interface ShareProps {
  picture: SharePicture | null;
  /** The address of this view. Whatever it says about a corner is taken out before it is copied or sent. */
  link: string;
}

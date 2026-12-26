import { useEffect, useRef, useState } from "preact/hooks";
import { useSpeech } from "../words/context.ts";
import { drawShare, TALL, WIDE, type Size } from "./draw.ts";
import type { ShareProps } from "./props.ts";
import "./share.css";

export function Share(p: ShareProps & { cityName: string }) {
  const { w } = useSpeech();
  const [size, setSize] = useState<Size>(WIDE);
  const [copied, setCopied] = useState(false);
  const preview = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!p.picture) return;
    const canvas = drawShare(p.picture, size, p.cityName, w.share);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", w.share.alt);
    preview.current?.replaceChildren(canvas);
  }, [p.picture, size, p.cityName]);

  const save = () => {
    if (!p.picture) return;
    drawShare(p.picture, size, p.cityName, w.share).toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `minutes-to-go-${p.cityName.toLowerCase().replace(/\s+/g, "-")}.png`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
  };

  return (
    <div class="share">
      <div class="sizes">
        <button
          class="btn"
          type="button"
          aria-pressed={size === WIDE}
          onClick={() => setSize(WIDE)}
        >
          {w.share.wide}
        </button>
        <button
          class="btn"
          type="button"
          aria-pressed={size === TALL}
          onClick={() => setSize(TALL)}
        >
          {w.share.tall}
        </button>
      </div>
      <div class="preview" ref={preview} />
      <div class="actions">
        <button class="btn" type="button" onClick={save}>
          {w.share.picture}
        </button>
        <button
          class="btn"
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(p.link).then(() => setCopied(true));
          }}
        >
          {w.share.link}
        </button>
      </div>
      <p class="mute" role="status">
        {copied ? w.share.copied : w.share.note}
      </p>
    </div>
  );
}

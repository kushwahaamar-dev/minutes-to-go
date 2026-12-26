import { useEffect, useRef, useState } from "preact/hooks";
import { useSpeech } from "../words/context.ts";
import { withoutPosition } from "./link.ts";
import { TALL, WIDE, type ShareProps, type Size } from "./props.ts";
import { loadFonts } from "./text.ts";
import "./share.css";

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));

export function Share(p: ShareProps) {
  const { w } = useSpeech();
  const [size, setSize] = useState<Size>(WIDE);
  const [message, setMessage] = useState<"copied" | "failed" | null>(null);
  const [ready, setReady] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const link = withoutPosition(p.link);

  useEffect(() => {
    void loadFonts().then(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!p.picture || !ready) return;
    const canvas = p.picture.draw(size);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", w.share.alt);
    preview.current?.replaceChildren(canvas);
  }, [p.picture, size, ready]);

  const file = async () => {
    const blob = p.picture && (await toBlob(p.picture.draw(size)));
    return blob && new File([blob], `${p.picture!.name}.png`, { type: "image/png" });
  };

  const canShare =
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [new File([], "a.png", { type: "image/png" })] });

  const send = async () => {
    const picture = await file();
    if (!picture) return;
    try {
      await navigator.share({ files: [picture], title: p.picture!.title, url: link });
    } catch {
      // closing the share sheet is a way of saying no
    }
  };

  const save = async () => {
    const picture = await file();
    if (!picture) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(picture);
    a.download = picture.name;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const copy = () =>
    navigator.clipboard
      ?.writeText(link)
      .then(() => setMessage("copied"))
      .catch(() => setMessage("failed"));

  return (
    <div class="share">
      <div class="sizes" role="group" aria-label={w.share.size}>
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
        {canShare ? (
          <button class="btn" type="button" onClick={send}>
            {w.share.send}
          </button>
        ) : (
          <button class="btn" type="button" onClick={save}>
            {w.share.picture}
          </button>
        )}
        <button class="btn" type="button" onClick={copy}>
          {w.share.link}
        </button>
      </div>
      <p class="mute" role="status">
        {message === "copied"
          ? w.share.copied
          : message === "failed"
            ? w.share.failed
            : w.share.note}
      </p>
    </div>
  );
}

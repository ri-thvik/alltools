import { useState, useEffect, useRef } from "react";
import { Shell, useTool, Preview } from "../Workspace";
import {
  images,
  format,
  canvas,
  check,
  encode,
  picture,
  languages,
  ocrNote,
  recognize,
  text,
  json,
  file,
  size,
} from "../common.mjs";
import color from "tinycolor2";
const choices = ["Free", "1:1", "4:3", "16:9"],
  positions = [
    "Bottom right",
    "Center",
    "Top left",
    "Top right",
    "Bottom left",
  ],
  tools = ["Crop", "Rectangle", "Ellipse", "Highlight", "Text"];
function draw(ctx, a) {
  const { x, y, w, h, mode, tint, caption, fontSize } = a;
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = tint;
  ctx.lineWidth = Math.max(2, ctx.canvas.width / 400);
  if (mode === "Text") {
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textBaseline = "top";
    ctx.fillText(caption, x, y);
  } else if (mode === "Highlight") {
    ctx.globalAlpha = 0.4;
    ctx.fillRect(x, y, w, h);
  } else if (mode === "Rectangle") ctx.strokeRect(x, y, w, h);
  else {
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}
export default function ImageTool({ id, reset }) {
  const s = useTool({
      format: id === "image-compressor" ? "JPG" : "PNG",
      quality: 80,
      lock: true,
      ratio: "Free",
      angle: "90",
      caption: "TOOLBOX",
      font: "sans-serif",
      fontSize: 42,
      opacity: 65,
      position: positions[0],
      lang: "English",
      threshold: 150,
      brightness: 110,
      contrast: 110,
      saturation: 115,
      sharpness: 0,
      mode: "Crop",
      tint: "#ff6021",
      preset: "Custom",
      marks: [],
    }),
    { files, v, update, B } = s,
    f = files[0],
    kind = id.replace("image-", ""),
    resize = kind === "resizer",
    rotate = kind === "rotator",
    crop = kind === "cropper",
    editor = kind === "screenshot-editor",
    mark = kind === "watermark",
    enhance = kind === "enhancer",
    threshold = kind === "text-background-remover",
    bg = kind === "background-remover",
    picker = kind === "color-picker",
    from = kind === "base64-to-image",
    ocr = kind === "to-text",
    compress = kind === "compressor",
    convert = kind === "converter",
    interactive = editor || crop || picker,
    output = compress || convert || resize || rotate || enhance || mark || crop;
  const [dim, D] = useState(null),
    [box, setBox] = useState(null),
    start = useRef(null);
  useEffect(() => {
    D(null);
    setBox(null);
    update({ marks: [], crop: null, preset: "Custom" });
  }, [f]);
  function loaded(e) {
    const img = e.target,
      w = img.naturalWidth,
      h = img.naturalHeight;
    D([w, h]);
    update({ width: w, height: h });
  }
  function point(e) {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top].map((p, i) =>
      Math.max(
        0,
        Math.min(
          dim[i] - 1,
          Math.round((p / (i ? r.height : r.width)) * dim[i]),
        ),
      ),
    );
  }
  function select(e) {
    if (!interactive || !dim) return;
    e.preventDefault();
    const [x, y] = point(e);
    if (picker) {
      const ctx = canvas(1, 1).getContext("2d");
      ctx.drawImage(e.currentTarget, -x, -y);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data,
        c = color({ r, g, b });
      s.O(text([c.toHexString(), c.toRgbString(), c.toHslString()].join("\n")));
      return;
    }
    start.current = [x, y];
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e, end = false) {
    if (!start.current) return;
    const [a, b] = start.current,
      [i, j] = point(e);
    let x = Math.min(i, a),
      y = Math.min(j, b),
      w = Math.abs(i - a),
      h = Math.abs(j - b);
    if (v.mode === "Crop" && v.ratio !== "Free") {
      const [rw, rh] = v.ratio.split(":").map(Number);
      w = Math.floor(Math.min(w, ((dim[1] - y) * rw) / rh));
      h = Math.floor((w * rh) / rw);
    }
    const r = { x, y, w, h };
    setBox(r);
    if (end) {
      start.current = null;
      if ((w && h) || v.mode === "Text") {
        if (v.mode === "Crop") update({ crop: r });
        else
          update({
            marks: [
              ...v.marks,
              {
                ...r,
                mode: v.mode,
                tint: v.tint,
                caption: v.caption,
                fontSize: v.fontSize,
              },
            ],
          });
      }
      setBox(null);
    }
  }
  const area = box || v.crop;
  async function run() {
    if (from) {
      const raw = v.data
        .trim()
        .replace(/^data:image\/[\w.+-]+;base64,/, "")
        .replace(/\s/g, "");
      check(raw.length < 30000000, "Base64 input too large.");
      const blob = new Blob([
        Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)),
      ]);
      const im = await picture(blob),
        c = canvas(im.width, im.height);
      c.getContext("2d").drawImage(im, 0, 0);
      im.close();
      return encode(c);
    }
    if (kind === "to-base64")
      return text(
        await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result);
          r.onerror = reject;
          r.readAsDataURL(f);
        }),
      );
    if (ocr) return recognize([f], v.lang, B);
    if (bg) {
      B("Loading segmentation model…");
      try {
        const { removeBackground } = await import("@imgly/background-removal");
        const blob = await removeBackground(f, {
          publicPath: location.origin + "/model/",
          model: "isnet_quint8",
          progress: (key, current, total) =>
            B(
              key +
                (total
                  ? " · " + Math.round((current / total) * 100) + "%"
                  : ""),
            ),
        });
        return file(blob, "subject.png");
      } catch {
        throw Error(
          "Segmentation failed. The model may be unavailable, the network blocked or this browser short on memory. Try a smaller photo in current desktop Chrome with network access.",
        );
      }
    }
    const results = [];
    for (const [index, src] of files.entries()) {
      B(`Processing image ${index + 1} of ${files.length}`);
      const im = await picture(src),
        W = im.width,
        H = im.height;
      if (kind === "metadata-viewer") {
        const exifr = await import("exifr");
        return text(
          json({
            name: f.name,
            type: f.type,
            bytes: f.size,
            width: W,
            height: H,
            metadata: await exifr.default.parse(f).catch(() => undefined),
          }),
          "json",
        );
      }
      if (crop) check(v.crop, "Drag over the image to choose an area.");
      if (editor)
        check(v.crop || v.marks.length, "Add a crop or an annotation first.");
      const r = v.crop || { x: 0, y: 0, w: W, h: H },
        turn = rotate && +v.angle % 180;
      let w = resize ? v.width : turn ? H : r.w,
        h = resize ? v.height : turn ? W : r.h;
      const c = canvas(w, h),
        ctx = c.getContext("2d");
      if (v.format === "JPG") {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, w, h);
      }
      ctx.save();
      if (rotate) {
        ctx.translate(w / 2, h / 2);
        ctx.rotate((v.angle * Math.PI) / 180);
        ctx.scale(v.flipX ? -1 : 1, v.flipY ? -1 : 1);
        ctx.translate(-W / 2, -H / 2);
      }
      if (enhance) {
        check(
          "filter" in ctx,
          "Canvas filters require a current Chrome or Firefox browser.",
        );
        ctx.filter = `brightness(${v.brightness}%) contrast(${v.contrast}%) saturate(${v.saturation}%)`;
      }
      ctx.drawImage(im, r.x, r.y, r.w, r.h, 0, 0, turn ? W : w, turn ? H : h);
      im.close();
      ctx.restore();
      if (editor) {
        ctx.translate(-r.x, -r.y);
        v.marks.forEach((a) => draw(ctx, a));
      }
      if (mark) {
        const center = v.position === "Center",
          pad = Math.min(w, h) * 0.05;
        ctx.fillStyle = v.tint;
        ctx.font = `bold ${v.fontSize}px ${v.font}`;
        ctx.globalAlpha = v.opacity / 100;
        ctx.textBaseline = center
          ? "middle"
          : v.position.startsWith("Top")
            ? "top"
            : "bottom";
        ctx.textAlign = center
          ? "center"
          : v.position.endsWith("left")
            ? "left"
            : "right";
        ctx.fillText(
          v.caption,
          center ? w / 2 : ctx.textAlign === "left" ? pad : w - pad,
          center ? h / 2 : ctx.textBaseline === "top" ? pad : h - pad,
          w - pad * 2,
        );
      }
      if (threshold || (enhance && v.sharpness)) {
        const pixels = ctx.getImageData(0, 0, w, h),
          d = pixels.data,
          orig = threshold ? null : d.slice(),
          k = v.sharpness / 100;
        for (let i = 0; i < d.length; i += 4) {
          if (threshold) {
            const light = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            if (v.light ? light < v.threshold : light > v.threshold)
              d[i + 3] = 0;
          } else if (
            i >= 4 * w &&
            i < d.length - 4 * w &&
            (i / 4) % w > 0 &&
            (i / 4) % w < w - 1
          )
            for (let j = i; j < i + 3; j++)
              d[j] =
                orig[j] * (1 + 4 * k) -
                k *
                  (orig[j - 4] +
                    orig[j + 4] +
                    orig[j - 4 * w] +
                    orig[j + 4 * w]);
        }
        ctx.putImageData(pixels, 0, 0);
      }
      results.push(
        await encode(c, v.format, v.quality, kind + "-" + (index + 1)),
      );
    }
    return {
      outputs: results,
      note: compress
        ? results
            .map(
              (a, i) =>
                `${files[i].name}: ${size(files[i].size)} → ${size(a.blob.size)}${a.blob.size >= files[i].size ? " (not smaller)" : ""}`,
            )
            .join(" · ")
        : "Output preview",
    };
  }
  const range = (label, max = 200) => [label, "range", { min: 0, max }],
    dimension = (label, key, other, ratio) =>
      resize && [
        label,
        "number",
        {
          min: 1,
          max: 16000,
          onChange: (e) => {
            const val = +e.target.value;
            update({
              [key]: val || "",
              preset: "Custom",
              ...(v.lock && dim
                ? { [other]: Math.max(1, Math.round(val * ratio)) }
                : {}),
            });
          },
        },
      ],
    ratio = dim ? dim[0] / dim[1] : 1;
  const fields = {
    data: from && ["Image Base64", "area"],
    lang: ocr && ["Language", languages],
    preset: resize && [
      "Preset (long edge)",
      ["Custom", "640", "1280", "1920"],
      {
        onChange: (e) => {
          const a = e.target.value;
          update({
            preset: a,
            ...(a === "Custom"
              ? {}
              : {
                  width: Math.round(+a * Math.min(1, ratio)),
                  height: Math.round(+a * Math.min(1, 1 / ratio)),
                }),
          });
        },
      },
    ],
    width: dimension("Width (px)", "width", "height", 1 / ratio),
    height: dimension("Height (px)", "height", "width", ratio),
    lock: resize && ["Maintain aspect ratio", "checkbox"],
    angle: rotate && ["Clockwise degrees", ["0", "90", "180", "270"]],
    flipX: rotate && ["Flip horizontally", "checkbox"],
    flipY: rotate && ["Flip vertically", "checkbox"],
    mode: editor && ["Action", tools],
    ratio: (crop || (editor && v.mode === "Crop")) && ["Aspect ratio", choices],
    caption: (mark || (editor && v.mode === "Text")) && "Overlay text",
    font: mark && ["Font", ["sans-serif", "serif", "monospace"]],
    fontSize: (mark || (editor && v.mode === "Text")) && [
      "Font size (px)",
      "number",
      { min: 1, max: 2000 },
    ],
    tint: (mark || editor) && ["Color", "color"],
    opacity: mark && range("Opacity", 100),
    position: mark && ["Position", positions],
    threshold: threshold && range("Threshold", 255),
    light: threshold && ["Keep light text", "checkbox"],
    brightness: enhance && range("Brightness"),
    contrast: enhance && range("Contrast"),
    saturation: enhance && range("Saturation"),
    sharpness: enhance && range("Sharpness", 100),
    format: output && ["Output format", compress ? ["JPG", "WebP"] : format],
    quality: output && v.format !== "PNG" && range("Quality", 100),
  };
  return (
    <Shell
      {...{ id, reset, fields }}
      accept={from ? null : images}
      state={s}
      multiple={compress || convert}
      run={picker ? null : run}
      action={
        bg
          ? "Load model & remove background"
          : ocr
            ? "Recognize text"
            : compress
              ? "Compress images"
              : interactive
                ? "Apply changes"
                : "Process"
      }
      help={
        picker
          ? "Click a pixel in the original to sample its color."
          : interactive
            ? "Drag on the original to select a region. Choose an action before drawing. Text is placed at the click point."
            : bg
              ? "Requires WebAssembly, a modern browser and ample RAM. Downloads about 56 MB of model and runtime files from this site. Inference runs locally."
              : threshold
                ? "Works best on high-contrast lettering against a uniform background. Adjust and reprocess to refine."
                : ocr
                  ? ocrNote
                  : compress
                    ? "Lossy compression. Transparent areas become white in JPG. Some results may be larger."
                    : "Static raster images only. Exports may discard metadata."
      }
    >
      {f && (
        <>
          <p>Original {dim && `· ${dim[0]} × ${dim[1]}`}</p>
          <div className="board">
            <Preview
              key={f.name}
              blob={f}
              onLoad={loaded}
              onError={() =>
                s.E("Invalid image. Choose a readable PNG, JPG or WebP.")
              }
              className={interactive ? "selectable" : ""}
              onPointerDown={select}
              onPointerMove={(e) => move(e)}
              onPointerUp={(e) => move(e, true)}
              onPointerCancel={() => (start.current = null)}
            />
            {dim && area && (
              <div
                className="box"
                style={{
                  left: (100 * area.x) / dim[0] + "%",
                  top: (100 * area.y) / dim[1] + "%",
                  width: (100 * area.w) / dim[0] + "%",
                  height: (100 * area.h) / dim[1] + "%",
                }}
              />
            )}
            {dim && editor && (
              <svg
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  pointerEvents: "none",
                }}
                viewBox={`0 0 ${dim[0]} ${dim[1]}`}
              >
                {v.marks.map(
                  ({ mode, x, y, w, h, tint, caption, fontSize }, i) =>
                    mode === "Text" ? (
                      <text
                        key={i}
                        x={x}
                        y={y + fontSize}
                        fill={tint}
                        fontSize={fontSize}
                      >
                        {caption}
                      </text>
                    ) : mode === "Ellipse" ? (
                      <ellipse
                        key={i}
                        cx={x + w / 2}
                        cy={y + h / 2}
                        rx={w / 2}
                        ry={h / 2}
                        fill="none"
                        stroke={tint}
                      />
                    ) : (
                      <rect
                        key={i}
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        fill={mode === "Highlight" ? tint : "none"}
                        stroke={tint}
                        opacity={mode === "Highlight" ? 0.4 : 1}
                      />
                    ),
                )}
              </svg>
            )}
          </div>
          {v.crop && (
            <button type="button" onClick={() => update({ crop: null })}>
              Clear selection
            </button>
          )}
          {v.marks.length > 0 && (
            <button
              type="button"
              onClick={() => update({ marks: v.marks.slice(0, -1) })}
            >
              Undo annotation
            </button>
          )}
        </>
      )}
    </Shell>
  );
}

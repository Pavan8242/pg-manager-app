import { RUPEE } from "./constants.js";

export function money(v) {
  return RUPEE + Number(v || 0).toLocaleString("en-IN");
}

export function readImage(file) {
  return new Promise((r) => {
    if (!file) return r("");
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Resize to max 300x300 and compress to keep localStorage happy
        const MAX = 300;
        const scale = Math.min(1, MAX / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        r(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.onerror = () => r("");
      img.src = e.target.result;
    };
    reader.onerror = () => r("");
    reader.readAsDataURL(file);
  });
}

export function optionList(items, placeholder = "-- Select --") {
  return [
    { value: "", label: placeholder },
    ...items.map((i) => ({ value: i.id, label: i.displayName || i.name })),
  ];
}

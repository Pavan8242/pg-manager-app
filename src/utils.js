import { RUPEE } from "./constants.js";

export function money(v) {
  return RUPEE + Number(v || 0).toLocaleString("en-IN");
}

export function readImage(file) {
  return new Promise((r) => {
    if (!file) return r("");
    const reader = new FileReader();
    reader.onload = (e) => r(e.target.result);
    reader.readAsDataURL(file);
  });
}

export function optionList(items, placeholder = "-- Select --") {
  return [
    { value: "", label: placeholder },
    ...items.map((i) => ({ value: i.id, label: i.displayName || i.name })),
  ];
}

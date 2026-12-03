type DismissLayer = {
  id: symbol;
  dismiss: () => void;
};

const layers: DismissLayer[] = [];
let listening = false;

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape") return;
  const top = layers.at(-1);
  if (!top) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  top.dismiss();
}

/** Register an open overlay; Escape dismisses only the most recently opened one. */
export function registerDismissLayer(dismiss: () => void): () => void {
  const layer = { id: Symbol(), dismiss };
  layers.push(layer);

  if (!listening) {
    window.addEventListener("keydown", onKeyDown);
    listening = true;
  }

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    const index = layers.findIndex((entry) => entry.id === layer.id);
    if (index >= 0) layers.splice(index, 1);

    if (layers.length === 0 && listening) {
      window.removeEventListener("keydown", onKeyDown);
      listening = false;
    }
  };
}

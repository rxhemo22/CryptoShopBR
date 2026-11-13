import { onBeforeUnmount, toValue, watchEffect } from "vue";
import type { MaybeRefOrGetter } from "vue";

interface SeoMeta {
  title?: string;
  description?: string;
}

const appName = import.meta.env.VITE_APP_NAME ?? "Your Store";

function getDescriptionTag(): HTMLMetaElement {
  let el = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!el) {
    el = document.createElement("meta");
    el.name = "description";
    document.head.appendChild(el);
  }
  return el;
}

/** Sets the page title and meta description. Accepts a plain object, ref or getter. */
export function useSeo(meta: MaybeRefOrGetter<SeoMeta>): void {
  const tag = getDescriptionTag();
  const originalDescription = tag.content;

  watchEffect(() => {
    const { title, description } = toValue(meta);
    if (title) document.title = `${title} · ${appName}`;
    if (description) tag.content = description;
  });

  onBeforeUnmount(() => {
    tag.content = originalDescription;
  });
}

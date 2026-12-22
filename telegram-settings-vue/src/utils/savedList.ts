import {onMounted, ref, type Ref} from "vue";
import {getJsonSetting, setJsonSetting} from "./settings";

/** Loads and changes a list setting. `selected` is the item in the editor, also a new one. */
export function useSavedList<T extends { UUID: string }>(key: string) {
  const items = ref([]) as Ref<T[]>;
  const selected = ref() as Ref<T | undefined>;
  const gotData = ref(import.meta.env.DEV);

  onMounted(async () => {
    items.value = await getJsonSetting<T[]>(key, []);
    gotData.value = true;
  });

  const isNew = (item: T) => !items.value.some(({UUID}) => UUID === item.UUID);

  async function store(changed: T[]) {
    await setJsonSetting(key, changed);
    items.value = changed;
    selected.value = undefined;
  }

  const save = (item: T) => store(isNew(item)
    ? [...items.value, item]
    : items.value.map((old) => old.UUID === item.UUID ? item : old));

  const remove = (item: T) => store(items.value.filter(({UUID}) => UUID !== item.UUID));

  return {items, selected, gotData, isNew, save, remove};
}

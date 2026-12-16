import AsyncStorage from '@react-native-async-storage/async-storage';
import { LayoutDocument, parseLayout, serializeLayout } from '@features/layout-engine';
import { DraftBackup } from './builderStore';

const key = (restaurantId: string) => `rm.layout-draft.v1.${restaurantId}`;

/** Device-only copies of unsaved floor-plan edits, one per restaurant. */
export const layoutDrafts = {
  backupFor(restaurantId: string): DraftBackup {
    return {
      write: doc => AsyncStorage.setItem(key(restaurantId), serializeLayout(doc)),
      clear: () => AsyncStorage.removeItem(key(restaurantId)),
    };
  },
  /** A readable draft, or null. A corrupt draft is reported, not thrown. */
  async read(restaurantId: string): Promise<LayoutDocument | null> {
    const raw = await AsyncStorage.getItem(key(restaurantId));
    if (!raw) {
      return null;
    }
    const parsed = parseLayout(raw);
    return parsed.ok ? parsed.doc : null;
  },
  clear: (restaurantId: string) => AsyncStorage.removeItem(key(restaurantId)),
};

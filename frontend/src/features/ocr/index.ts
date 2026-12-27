import { AppState } from 'react-native';
import TextRecognition, { TextRecognitionScript } from '@react-native-ml-kit/text-recognition';
import { withTransaction } from '@core/database';
import { rows, run, assign } from '@core/database/library';
import { SettingsStorage } from '@core/storage';
import { generateId, sleep } from '@core/utils';
import { CategorizationEngine } from '../categorization/engine';
import { access } from '../scanner/data/access';
import { create } from 'zustand';

const engine = new CategorizationEngine();
export const useOCR = create(() => ({ running: false, done: 0, failed: 0 }));
let cancelled = false;
export function pauseOCR() {
  cancelled = true;
}

export function saveText(id: string, text: string, manual: boolean) {
  withTransaction(() => {
    const custom = rows<{ category_id: string }>(
      'SELECT category_id FROM classification_rules WHERE instr(lower(?),lower(term))>0 ORDER BY length(term) DESC LIMIT 1',
      [text],
    )[0];
    const slug = engine.categorize(text).category;
    const category =
      custom?.category_id ??
      rows<{ id: string }>('SELECT id FROM categories WHERE slug=?', [slug])[0]?.id;
    // UPDATE instead of REPLACE keeps external-content FTS triggers in sync.
    if (
      !run(
        'UPDATE ocr_results SET extracted_text=?,processed_at=?,blocks_json=NULL WHERE screenshot_id=?',
        [text, Date.now(), id],
      )
    )
      run('INSERT INTO ocr_results(id,screenshot_id,extracted_text,processed_at) VALUES(?,?,?,?)', [
        generateId(),
        id,
        text,
        Date.now(),
      ]);
    run('UPDATE screenshots SET attempts=0,manual_text=? WHERE id=?', [Number(manual), id]);
    if (category) assign(id, category);
  });
}

export async function processOCR(
  retry = false,
  allowed = () => AppState.currentState === 'active',
) {
  if (useOCR.getState().running || !SettingsStorage.get().autoOCR) return;
  cancelled = false;
  useOCR.setState({ running: true, done: 0, failed: 0 });
  try {
    if (retry) run('UPDATE screenshots SET attempts=0 WHERE attempts>=3');
    while (
      !cancelled &&
      allowed() &&
      SettingsStorage.get().autoOCR &&
      (await access()) !== 'none'
    ) {
      const batch = rows<{ id: string; uri: string; modified_at: number; attempts: number }>(
        `SELECT id,uri,modified_at,attempts FROM library s WHERE attempts<3 AND manual_text=0 AND NOT EXISTS(SELECT 1 FROM ocr_results WHERE screenshot_id=s.id) ORDER BY created_at DESC LIMIT 10`,
      );
      if (!batch.length) break;
      for (const item of batch) {
        if (cancelled || !allowed() || !SettingsStorage.get().autoOCR) return;
        try {
          if (item.attempts) await sleep(item.attempts * 500);
          const script = SettingsStorage.get().devanagari
            ? TextRecognitionScript.DEVANAGARI
            : TextRecognitionScript.LATIN;
          const { text } = await TextRecognition.recognize(item.uri, script);
          if (cancelled) return;
          if (
            rows('SELECT id FROM library WHERE id=? AND modified_at=? AND manual_text=0', [
              item.id,
              item.modified_at,
            ]).length
          ) {
            saveText(item.id, text, false);
            useOCR.setState((s) => ({ done: s.done + 1 }));
          }
        } catch {
          run('UPDATE screenshots SET attempts=attempts+1 WHERE id=? AND modified_at=?', [
            item.id,
            item.modified_at,
          ]);
          if (item.attempts === 2) useOCR.setState((s) => ({ failed: s.failed + 1 }));
        }
      }
    }
  } catch {
    useOCR.setState((s) => ({ failed: s.failed + 1 }));
  } finally {
    useOCR.setState({ running: false });
  }
}

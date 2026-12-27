import { rows } from '@core/database/library';
import { SearchQuery, SearchResult, CategorySlug } from '@core/types';
import { mapRow } from '../scanner/data/ScreenshotDAO';
import { CLEANUP } from '@core/constants';

export function localSearch(
  query: SearchQuery,
  text: string,
  intent: CategorySlug | null,
): SearchResult[] {
  const filters: string[] = [];
  const args: unknown[] = [];
  const add = (clause: string, ...values: unknown[]) => {
    filters.push(clause);
    args.push(...values);
  };
  if (query.categoryFilter) add("coalesce(c.slug,'uncategorized')=?", query.categoryFilter);
  if (query.isFavorite != null) add('s.is_favorite=?', Number(query.isFavorite));
  if (query.dateRange)
    add('s.created_at BETWEEN ? AND ?', query.dateRange.start, query.dateRange.end);
  const terms = text
    .toLowerCase()
    .replace(/\b(my|screenshots?|containing|from|all)\b/g, ' ')
    .replace(/\b(large|duplicates?|favou?rites?|email addresses|last week)\b/g, (word) => {
      if (word === 'large') add('s.size_bytes>?', CLEANUP.LARGE_FILE_BYTES);
      else if (word.startsWith('dup')) add('s.is_duplicate=1');
      else if (word.startsWith('fav')) add('s.is_favorite=1');
      else if (word === 'last week') {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
        const end = date.getTime();
        date.setDate(date.getDate() - 7);
        add('s.created_at>=? AND s.created_at<?', date.getTime(), end);
      } else add("o.extracted_text LIKE '%_@_%._%'");
      return ' ';
    })
    .replace(
      /\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/g,
      (month) => {
        const num =
          'january february march april may june july august september october november december'
            .split(' ')
            .indexOf(month) + 1;
        add("cast(strftime('%m',s.created_at/1000,'unixepoch','localtime') AS INTEGER)=?", num);
        return ' ';
      },
    )
    .replace(/\borders\b/g, 'order')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 10);
  const fts = rows("SELECT 1 FROM sqlite_master WHERE name='ocr_fts'").length > 0;
  const matches: string[] = [];
  const params: unknown[] = [];
  for (const term of terms) {
    const token = term.replace(/[^a-z0-9]/gi, '');
    const indexed = fts && token.length > 0 && (token === term || /^₹\d+$/.test(term));
    matches.push(`(instr(lower(s.filename),?) OR instr(lower(c.name),?) OR
 s.id IN (SELECT screenshot_id FROM screenshot_tags st JOIN tags t ON t.id=st.tag_id WHERE instr(lower(t.name),?)) OR
 s.id IN (SELECT screenshot_id FROM collection_items ci JOIN collections f ON f.id=ci.collection_id WHERE instr(lower(f.name),?)) OR
 ${indexed ? 's.id IN (SELECT screenshot_id FROM ocr_fts WHERE ocr_fts MATCH ?)' : 'instr(lower(o.extracted_text),?)'})`);
    params.push(term, term, term, term, indexed ? '"' + token + '"*' : term);
  }
  if (matches.length) {
    const category = intent && terms.length === 1;
    add(
      '(' + matches.join(' AND ') + (category ? ' OR c.slug=?' : '') + ')',
      ...params,
      ...(category ? [intent] : []),
    );
  }
  if (!filters.length) return [];
  const result = rows(
    `SELECT s.*,o.extracted_text AS ocr_text,c.name AS category,
 CASE WHEN instr(lower(s.filename),?) THEN 1.0 WHEN instr(lower(o.extracted_text),?) THEN 0.95 ELSE 0.75 END AS score
 FROM library s LEFT JOIN ocr_results o ON o.screenshot_id=s.id LEFT JOIN categories c ON c.id=s.category_id
 WHERE ${filters.join(' AND ')} ORDER BY score DESC,s.created_at DESC,s.id LIMIT ? OFFSET ?`,
    [terms.join(' '), terms.join(' '), ...args, query.limit, query.offset],
  );
  return result.map((r) => {
    const screenshot = mapRow(r);
    const content = screenshot.ocrText ?? '';
    const index = terms.length ? content.toLowerCase().indexOf(terms[0]) : -1;
    const start = Math.max(0, index - 35);
    return {
      screenshot,
      matchedCategory: r.category as string | null,
      relevanceScore: Number(r.score),
      matchedText: content.slice(start, start + 145),
      highlightRanges:
        index < 0 ? [] : [{ start: index - start, end: index - start + terms[0].length }],
    };
  });
}

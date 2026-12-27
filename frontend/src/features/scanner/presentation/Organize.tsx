import React, { useState } from 'react';
import { Modal, View, TextInput, ScrollView, Pressable, Text, Alert } from 'react-native';
import { useTheme } from '@core/theme';
import { generateId } from '@core/utils';
import { withTransaction } from '@core/database';
import {
  categories,
  collections,
  membership,
  assign,
  rows,
  run,
  createFolder,
} from '@core/database/library';

export function Organize({ ids, done }: { ids: string[]; done: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const theme = useTheme();
  const color = theme.colors.onSurface;
  const primary = theme.colors.primary;
  const finish = (action: () => void) => {
    try {
      action();
      setName('');
      setOpen(false);
      done();
    } catch {
      Alert.alert('Could not organize', 'Check the name and try again.');
    }
  };
  const label = name.trim();
  function option(title: string, action: () => void, key = title) {
    return (
      <Pressable
        accessibilityRole="button"
        key={key}
        onPress={() => finish(action)}
        style={{ padding: 13, borderBottomWidth: 1, borderColor: theme.colors.divider }}
      >
        <Text style={{ color, fontSize: 16 }}>{title}</Text>
      </Pressable>
    );
  }
  function tag() {
    withTransaction(() => {
      run('INSERT OR IGNORE INTO tags(id,name) VALUES(?,?)', [generateId(), label]);
      for (const id of ids)
        run('INSERT OR IGNORE INTO screenshot_tags SELECT ?,id FROM tags WHERE name=?', [
          id,
          label,
        ]);
    });
  }
  const current =
    open && ids.length === 1
      ? rows<{ category_id: string; uri: string }>(
          'SELECT category_id,uri FROM library WHERE id=?',
          ids,
        )[0]
      : null;
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={{ padding: 10 }}>
        <Text style={{ color: primary, fontWeight: '600' }}>Organize</Text>
      </Pressable>
      {open && (
        <Modal visible transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <View style={{ flex: 1, backgroundColor: '#0007', justifyContent: 'flex-end' }}>
            <View
              style={{
                backgroundColor: theme.colors.surface,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 20,
                maxHeight: '85%',
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                }}
              >
                <Text style={{ color, fontSize: 19, fontWeight: '600' }}>
                  Organize · {ids.length}
                </Text>
                <Pressable onPress={() => setOpen(false)} hitSlop={12}>
                  <Text style={{ color: primary }}>Close</Text>
                </Pressable>
              </View>
              <TextInput
                value={name}
                onChangeText={setName}
                maxLength={60}
                placeholder="Tag, folder, category or rule"
                placeholderTextColor={theme.colors.onSurfaceVariant}
                style={{
                  color,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: theme.colors.surfaceVariant,
                }}
              />
              <ScrollView keyboardShouldPersistTaps="handled">
                {!!label && (
                  <>
                    {option('Tag with “' + label + '”', tag)}
                    {option('Create folder and add', () =>
                      membership(createFolder(label).id, ids, true),
                    )}
                    {option('Create category and assign', () =>
                      withTransaction(() => {
                        const id = generateId();
                        run(
                          "INSERT INTO categories(id,name,slug,icon,color) VALUES(?,?,?,'folder','#6366F1')",
                          [id, label, id],
                        );
                        ids.forEach((key) => assign(key, id, true));
                      }),
                    )}
                    {current?.category_id &&
                      option('Future OCR containing this phrase → current category', () =>
                        run('INSERT OR REPLACE INTO classification_rules VALUES(?,?)', [
                          label,
                          current.category_id,
                        ]),
                      )}
                    {current?.category_id &&
                      categories().some((c) => c.id === current.category_id && !c.isSystem) &&
                      option('Rename current category', () =>
                        run('UPDATE categories SET name=? WHERE id=? AND is_system=0', [
                          label,
                          current.category_id,
                        ]),
                      )}
                  </>
                )}
                {option('Archive in SnapSort', () => membership('col_archived', ids, true))}
                {collections()
                  .filter((c) => c.type === 'user')
                  .map((c) => (
                    <React.Fragment key={c.id}>
                      {option('Add to ' + c.name, () => membership(c.id, ids, true))}
                      {current &&
                        option('Use as cover for ' + c.name, () =>
                          run('UPDATE collections SET cover_image_uri=? WHERE id=?', [
                            current.uri,
                            c.id,
                          ]),
                        )}
                    </React.Fragment>
                  ))}
                <Text style={{ color: primary, marginTop: 16 }}>Assign category</Text>
                {categories().map((c) =>
                  option(
                    (current?.category_id === c.id ? '✓ ' : '') + c.name,
                    () => withTransaction(() => ids.forEach((id) => assign(id, c.id, true))),
                    c.id,
                  ),
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

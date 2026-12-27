import React, { useState } from 'react';
import { Modal, View, Pressable, FlatList, Image, Text } from 'react-native';
import { useTheme } from '@core/theme';
import { rows } from '@core/database/library';
import { formatBytes } from '@core/utils';
import { Viewer } from '../../scanner/presentation/Viewer';
import { removeMedia } from '../../scanner/data/removeMedia';
import { Button } from '@shared/components';

export function Review({ ids, close }: { ids: string[]; close: () => void }) {
  const { colors } = useTheme();
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [items] = useState(() =>
    rows<{ id: string; uri: string; filename: string; size_bytes: number }>(
      `SELECT id,uri,filename,size_bytes FROM library WHERE is_favorite=0 AND is_archived=0 AND id IN (${ids.map(() => '?').join(',')})`,
      ids,
    ),
  );
  const [chosen, setChosen] = useState(new Set<string>());
  const toggle = (id: string) => {
    const selected = new Set(chosen);
    if (!selected.delete(id)) selected.add(id);
    setChosen(selected);
  };
  return (
    <Modal onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 16 }}>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 }}
        >
          <Pressable hitSlop={10} onPress={close}>
            <Text style={{ color: colors.primary }}>Cancel</Text>
          </Pressable>
          <Text style={{ color: colors.onSurface, fontWeight: '600' }}>{chosen.size} selected</Text>
          <Pressable
            hitSlop={10}
            onPress={() => setChosen(new Set(chosen.size ? [] : items.map((i) => i.id)))}
          >
            <Text style={{ color: colors.primary }}>{chosen.size ? 'Clear' : 'Select all'}</Text>
          </Pressable>
        </View>
        <Text style={{ color: colors.onSurfaceVariant }}>
          Tap an image to preview. Tap its name to select.
        </Text>
        <FlatList
          data={items}
          extraData={chosen}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={{ flexDirection: 'row', paddingVertical: 8, alignItems: 'center' }}>
              <Pressable onPress={() => setPreview(item.uri)}>
                <Image
                  style={{ width: 72, height: 110, borderRadius: 10 }}
                  source={{ uri: item.uri }}
                />
              </Pressable>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: chosen.has(item.id) }}
                onPress={() => toggle(item.id)}
                style={{ flex: 1, padding: 14 }}
              >
                <Text style={{ color: colors.onSurface }}>{item.filename}</Text>
                <Text style={{ color: colors.primary }}>
                  {chosen.has(item.id) ? '✓ Selected' : 'Select'} · {formatBytes(item.size_bytes)}
                </Text>
              </Pressable>
            </View>
          )}
        />
        {chosen.size > 0 && (
          <Button
            title="Move selected to trash"
            loading={busy}
            onPress={async () => {
              if (busy) return;
              setBusy(true);
              try {
                if (await removeMedia([...chosen])) close();
              } finally {
                setBusy(false);
              }
            }}
          />
        )}
        {!!preview && <Viewer uri={preview} close={() => setPreview('')} />}
      </View>
    </Modal>
  );
}

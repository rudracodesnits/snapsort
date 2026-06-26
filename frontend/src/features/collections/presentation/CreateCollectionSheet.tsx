/**
 * SnapSort AI — Create Collection Bottom Sheet
 * Bottom sheet to input collection name and pick an icon
 */

import React, { forwardRef, useState, useImperativeHandle, useRef } from 'react';
import { View, StyleSheet, TextInput, Pressable, ScrollView } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@core/theme';
import { BottomSheet, BottomSheetRef, TitleLarge, LabelLarge, Button } from '@shared/components';

interface CreateCollectionSheetProps {
  onCreate: (name: string, icon: string) => void;
  onClose?: () => void;
}

const AVAILABLE_ICONS = [
  { name: 'folder', path: 'M3 7V19C3 20.105 3.895 21 5 21H19C20.105 21 21 20.105 21 19V7M3 7V5C3 3.895 3.895 3 5 3H9.5L12 6H19C20.105 6 21 6.895 21 8V7M3 7H21' },
  { name: 'star', path: 'M12 17.27L18.18 21L16.54 13.97L22 9.24L14.81 8.62L12 2L9.19 8.63L2 9.24L7.45 13.97L5.82 21L12 17.27Z' },
  { name: 'bookmark', path: 'M17 3H7C5.9 3 5 3.9 5 5V21L12 18L19 21V5C19 3.9 18.1 3 17 3Z' },
  { name: 'image', path: 'M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM19 19H5V5H19V19ZM14.14 11.86L11.14 15.86L9 13.14L6 17H18L14.14 11.86Z' },
  { name: 'heart', path: 'M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z' },
  { name: 'tag', path: 'M21.41 11.58L12.42 2.59C12.05 2.22 11.55 2 11 2H4C2.9 2 2 2.9 2 4V11C2 11.55 2.22 12.05 2.59 12.42L11.58 21.41C12.36 22.19 13.63 22.19 14.41 21.41L21.41 14.41C22.19 13.63 22.19 12.36 21.41 11.58ZM5.5 7C4.67 7 4 6.33 4 5.5C4 4.67 4.67 4 5.5 4C6.33 4 7 4.67 7 5.5C7 6.33 6.33 7 5.5 7Z' },
];

export const CreateCollectionSheet = forwardRef<BottomSheetRef, CreateCollectionSheetProps>(
  ({ onCreate, onClose }, ref) => {
    const theme = useTheme();
    const sheetRef = useRef<BottomSheetRef>(null);
    const [name, setName] = useState('');
    const [selectedIcon, setSelectedIcon] = useState('folder');

    useImperativeHandle(ref, () => ({
      open: () => {
        setName('');
        setSelectedIcon('folder');
        sheetRef.current?.open();
      },
      close: () => {
        sheetRef.current?.close();
      },
      snapTo: (idx: number) => {
        sheetRef.current?.snapTo(idx);
      },
    }));

    const handleCreate = () => {
      if (name.trim()) {
        onCreate(name.trim(), selectedIcon);
        sheetRef.current?.close();
      }
    };

    return (
      <BottomSheet ref={sheetRef} snapPoints={[0.45]} onClose={onClose}>
        <View style={styles.container}>
          <TitleLarge style={styles.title}>New Collection</TitleLarge>

          <TextInput
            placeholder="Collection Name"
            placeholderTextColor={theme.colors.onSurfaceVariant}
            value={name}
            onChangeText={setName}
            maxLength={30}
            style={[
              styles.input,
              {
                color: theme.colors.onSurface,
                backgroundColor: theme.colors.surfaceVariant,
                borderColor: theme.colors.outline,
              },
            ]}
            autoFocus
          />

          <LabelLarge style={styles.sectionTitle} color={theme.colors.onSurfaceVariant}>
            Select Icon
          </LabelLarge>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.iconList}
          >
            {AVAILABLE_ICONS.map((icon) => {
              const isSelected = selectedIcon === icon.name;
              return (
                <Pressable
                  key={icon.name}
                  onPress={() => setSelectedIcon(icon.name)}
                  style={[
                    styles.iconItem,
                    {
                      backgroundColor: isSelected
                        ? theme.colors.primaryContainer
                        : theme.colors.surfaceVariant,
                      borderColor: isSelected ? theme.colors.primary : 'transparent',
                    },
                  ]}
                >
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                    <Path
                      d={icon.path}
                      stroke={isSelected ? theme.colors.onPrimaryContainer : theme.colors.onSurfaceVariant}
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill={icon.name === 'star' || icon.name === 'heart' ? 'none' : undefined}
                    />
                  </Svg>
                </Pressable>
              );
            })}
          </ScrollView>

          <Button
            onPress={handleCreate}
            disabled={!name.trim()}
            variant="filled"
            style={styles.createBtn}
            title="Create Collection"
          />
        </View>
      </BottomSheet>
    );
  },
);

CreateCollectionSheet.displayName = 'CreateCollectionSheet';

const styles = StyleSheet.create({
  container: {
    gap: 16,
    paddingTop: 8,
  },
  title: {
    marginBottom: 8,
  },
  input: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  sectionTitle: {
    marginTop: 8,
  },
  iconList: {
    flexDirection: 'row',
    gap: 12,
  },
  iconItem: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  createBtn: {
    marginTop: 16,
  },
});

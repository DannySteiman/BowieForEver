import { useState } from 'react';
import { View, Text, Pressable, TextInput, ScrollView } from 'react-native';

const SUGGESTED_TAGS = [
  'parque', 'sofá', 'passeio', 'brincadeira', 'comida',
  'amigos', 'família', 'engraçado', 'carinhoso', 'protetor',
  'praia', 'viagem', 'veterinário', 'filhote',
];

interface TagSelectorProps {
  selected: string[];
  onChange: (tags: string[]) => void;
}

export function TagSelector({ selected, onChange }: TagSelectorProps) {
  const [custom, setCustom] = useState('');

  function toggleTag(tag: string) {
    if (selected.includes(tag)) {
      onChange(selected.filter((t) => t !== tag));
    } else if (selected.length < 5) {
      onChange([...selected, tag]);
    }
  }

  function addCustom() {
    const t = custom.trim().toLowerCase();
    if (t && !selected.includes(t) && selected.length < 5) {
      onChange([...selected, t]);
      setCustom('');
    }
  }

  return (
    <View className="mt-2">
      <Text className="text-gray-500 text-xs mb-2">Tags (máx. 5)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
        <View className="flex-row gap-2 pr-4">
          {SUGGESTED_TAGS.map((tag) => {
            const active = selected.includes(tag);
            return (
              <Pressable
                key={tag}
                onPress={() => toggleTag(tag)}
                className={`px-3 py-1.5 rounded-full border ${
                  active ? 'bg-bowie-900 border-bowie-900' : 'bg-white border-gray-200'
                }`}
              >
                <Text className={`text-xs font-medium ${active ? 'text-white' : 'text-gray-600'}`}>
                  #{tag}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View className="flex-row gap-2">
        <TextInput
          className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm"
          placeholder="Tag personalizada..."
          placeholderTextColor="#9ca3af"
          value={custom}
          onChangeText={setCustom}
          onSubmitEditing={addCustom}
          returnKeyType="done"
        />
        <Pressable onPress={addCustom} className="bg-bowie-100 rounded-xl px-3 py-2">
          <Text className="text-bowie-900 font-semibold text-sm">+</Text>
        </Pressable>
      </View>
    </View>
  );
}

import { View, Text, Pressable } from 'react-native';
import type { Reactions, ReactionType } from '@bowie/firebase';

const REACTIONS: { type: ReactionType; emoji: string; label: string }[] = [
  { type: 'love',    emoji: '❤️',  label: 'Amor' },
  { type: 'missYou', emoji: '😢',  label: 'Saudades' },
  { type: 'funny',   emoji: '😂',  label: 'Engraçado' },
  { type: 'like',    emoji: '👍',  label: 'Curtir' },
];

interface ReactionBarProps {
  reactions?: Reactions;
  currentUserId: string;
  onReact: (type: ReactionType) => void;
}

export function ReactionBar({ reactions, currentUserId, onReact }: ReactionBarProps) {
  const r = reactions ?? { love: [], missYou: [], funny: [], like: [] };

  const userReaction = REACTIONS.find(({ type }) =>
    (r[type] ?? []).includes(currentUserId)
  )?.type;

  return (
    <View className="flex-row gap-2 mt-2">
      {REACTIONS.map(({ type, emoji, label }) => {
        const count = (r[type] ?? []).length;
        const active = userReaction === type;
        return (
          <Pressable
            key={type}
            onPress={() => onReact(type)}
            className={`flex-row items-center gap-1 px-3 py-1.5 rounded-full border ${
              active
                ? 'bg-bowie-100 border-bowie-300'
                : 'bg-white border-gray-200'
            }`}
          >
            <Text className="text-sm">{emoji}</Text>
            {count > 0 && (
              <Text className={`text-xs font-semibold ${active ? 'text-bowie-900' : 'text-gray-500'}`}>
                {count}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

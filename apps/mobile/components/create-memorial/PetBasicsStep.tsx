import { View, Text, TextInput } from 'react-native';

interface Props {
  name: string;
  species: string;
  breed: string;
  onNameChange: (v: string) => void;
  onSpeciesChange: (v: string) => void;
  onBreedChange: (v: string) => void;
}

export function PetBasicsStep({
  name, species, breed,
  onNameChange, onSpeciesChange, onBreedChange,
}: Props) {
  return (
    <View>
      <Text className="text-bowie-900 font-semibold text-base mb-4">
        Informações do pet
      </Text>

      <TextInput
        className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800 mb-3"
        placeholder="Nome do pet (ex: Bowie)"
        placeholderTextColor="#9ca3af"
        value={name}
        onChangeText={onNameChange}
        autoCapitalize="words"
      />

      <TextInput
        className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800 mb-3"
        placeholder="Espécie (ex: Cachorro, Gato, Coelho...)"
        placeholderTextColor="#9ca3af"
        value={species}
        onChangeText={onSpeciesChange}
      />

      <TextInput
        className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800 mb-3"
        placeholder="Raça (opcional)"
        placeholderTextColor="#9ca3af"
        value={breed}
        onChangeText={onBreedChange}
      />
    </View>
  );
}

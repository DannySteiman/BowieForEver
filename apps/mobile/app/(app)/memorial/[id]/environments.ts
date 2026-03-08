import type { PresenceEnvironment } from '@bowie/firebase';

export interface Environment {
  id: PresenceEnvironment;
  label: string;
  emoji: string;
  gradient: [string, string, string];
  accentColor: string;
}

export const ENVIRONMENTS: Environment[] = [
  {
    id: 'night',
    label: 'Noite Estrelada',
    emoji: '🌌',
    gradient: ['#0a0f1e', '#1a1f3e', '#2a2f5e'],
    accentColor: '#93c5fd',
  },
  {
    id: 'field',
    label: 'Campo Aberto',
    emoji: '🌿',
    gradient: ['#1a3a2a', '#2d5a3f', '#3d7a54'],
    accentColor: '#86efac',
  },
  {
    id: 'park',
    label: 'Parque',
    emoji: '🌳',
    gradient: ['#1e3a1e', '#2d5a2d', '#3d7a3d'],
    accentColor: '#bbf7d0',
  },
  {
    id: 'white',
    label: 'Espaço Memorial',
    emoji: '🕊️',
    gradient: ['#e8e8e8', '#f5f5f5', '#ffffff'],
    accentColor: '#1e3a5f',
  },
];

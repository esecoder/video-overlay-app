'use client';

import { useState, useCallback } from 'react';

export interface Character {
  id: string;
  character: string;
  x: number;
  y: number;
  size: number;
  startTime: number;
  endTime: number;
}

interface CharacterEditorProps {
  videoElement: HTMLVideoElement | null;
  characters: Character[];
  onCharactersChange: (characters: Character[]) => void;
  videoDuration: number;
}

const EMOJI_OPTIONS = ['😀', '😂', '❤️', '👍', '🔥', '✨', '🎉', '💯', '🚀', '⭐', '🌟', '💫'];
const ALPHABET_OPTIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
const NUMBER_OPTIONS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export default function CharacterEditor({ 
  videoElement, 
  characters, 
  onCharactersChange,
  videoDuration 
}: CharacterEditorProps) {
  const [selectedCharacter, setSelectedCharacter] = useState<string>('A');
  const [characterType, setCharacterType] = useState<'alphabet' | 'numbers' | 'emojis'>('alphabet');
  const [selectedId, setSelectedId] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);

  const addCharacter = useCallback(() => {
    const currentTime = videoElement?.currentTime || 0;
    const newCharacter: Character = {
      id: Date.now().toString(),
      character: selectedCharacter,
      x: 100,
      y: 100,
      size: 48,
      startTime: currentTime,
      endTime: Math.min(currentTime + 2, videoDuration),
    };
    
    onCharactersChange([...characters, newCharacter]);
  }, [selectedCharacter, characters, onCharactersChange, videoElement, videoDuration]);

  const updateCharacter = useCallback((id: string, updates: Partial<Character>) => {
    const updated = characters.map(char => 
      char.id === id ? { ...char, ...updates } : char
    );
    onCharactersChange(updated);
  }, [characters, onCharactersChange]);

  const removeCharacter = useCallback((id: string) => {
    onCharactersChange(characters.filter(char => char.id !== id));
  }, [characters, onCharactersChange]);

  const handleMouseDown = useCallback((e: React.MouseEvent, id: string) => {
    setSelectedId(id);
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !selectedId || !videoElement) return;

    const rect = videoElement.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    updateCharacter(selectedId, { x, y });
  }, [isDragging, selectedId, videoElement, updateCharacter]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setSelectedId('');
  }, []);

  const selectedChar = characters.find(char => char.id === selectedId);

  const getCurrentOptions = () => {
    switch (characterType) {
      case 'alphabet': return ALPHABET_OPTIONS;
      case 'numbers': return NUMBER_OPTIONS;
      case 'emojis': return EMOJI_OPTIONS;
      default: return ALPHABET_OPTIONS;
    }
  };

  const handleCharacterTypeChange = (type: 'alphabet' | 'numbers' | 'emojis') => {
    setCharacterType(type);
    const options = type === 'alphabet' ? ALPHABET_OPTIONS : type === 'numbers' ? NUMBER_OPTIONS : EMOJI_OPTIONS;
    setSelectedCharacter(options[0]);
  };

  return (
    <div className="card">
      <h2 style={{ marginBottom: '16px', fontSize: '20px', fontWeight: '600' }}>
        Character Editor
      </h2>

      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
          <button 
            className={`btn ${characterType === 'alphabet' ? 'selected' : ''}`}
            onClick={() => handleCharacterTypeChange('alphabet')}
            style={{ 
              background: characterType === 'alphabet' ? '#3182ce' : '#e2e8f0',
              color: characterType === 'alphabet' ? 'white' : '#4a5568'
            }}
          >
            Alphabet
          </button>
          <button 
            className={`btn ${characterType === 'numbers' ? 'selected' : ''}`}
            onClick={() => handleCharacterTypeChange('numbers')}
            style={{ 
              background: characterType === 'numbers' ? '#3182ce' : '#e2e8f0',
              color: characterType === 'numbers' ? 'white' : '#4a5568'
            }}
          >
            Numbers
          </button>
          <button 
            className={`btn ${characterType === 'emojis' ? 'selected' : ''}`}
            onClick={() => handleCharacterTypeChange('emojis')}
            style={{ 
              background: characterType === 'emojis' ? '#3182ce' : '#e2e8f0',
              color: characterType === 'emojis' ? 'white' : '#4a5568'
            }}
          >
            Emojis
          </button>
        </div>
      </div>

      <div className="character-list">
        {getCurrentOptions().map((option) => (
          <div
            key={option}
            className={`character-item ${selectedCharacter === option ? 'selected' : ''}`}
            onClick={() => setSelectedCharacter(option)}
          >
            {option}
          </div>
        ))}
      </div>

      <button className="btn" onClick={addCharacter}>
        Add Character at Current Time
      </button>

      {characters.map((char) => (
        <div key={char.id} style={{ marginTop: '16px', padding: '16px', background: '#f7fafc', borderRadius: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '24px' }}>{char.character}</span>
            <button 
              onClick={() => removeCharacter(char.id)}
              style={{ background: '#e53e3e', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }}
            >
              Remove
            </button>
          </div>
          
          <div className="character-controls">
            <div className="input-group">
              <label>Size</label>
              <input
                type="range"
                min="20"
                max="100"
                value={char.size}
                onChange={(e) => updateCharacter(char.id, { size: parseInt(e.target.value) })}
              />
            </div>
            
            <div className="input-group">
              <label>Start Time</label>
              <input
                type="number"
                min="0"
                max={videoDuration}
                step="0.1"
                value={char.startTime || 0}
                onChange={(e) => updateCharacter(char.id, { startTime: parseFloat(e.target.value) || 0 })}
              />
            </div>
            
            <div className="input-group">
              <label>End Time</label>
              <input
                type="number"
                min="0"
                max={videoDuration}
                step="0.1"
                value={char.endTime || 0}
                onChange={(e) => updateCharacter(char.id, { endTime: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>
        </div>
      ))}

      {videoElement && (
        <div 
          style={{ position: 'relative', marginTop: '16px' }}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          {characters.map((char) => {
            const currentTime = videoElement.currentTime;
            const isVisible = currentTime >= char.startTime && currentTime <= char.endTime;
            
            if (!isVisible) return null;
            
            return (
              <div
                key={char.id}
                className="character-overlay"
                style={{
                  left: char.x,
                  top: char.y,
                  fontSize: char.size,
                  cursor: isDragging && selectedId === char.id ? 'grabbing' : 'grab'
                }}
                onMouseDown={(e) => handleMouseDown(e, char.id)}
              >
                {char.character}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
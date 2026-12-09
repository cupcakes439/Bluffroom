import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { WORD_CATEGORIES, DISCUSSION_PROMPTS } from '../data/words';
import { Copy, Check, Crown, Play, LogOut, Users, Trophy } from 'lucide-react';

export default function Lobby({ room, players, currentPlayerId, onLeaveRoom }) {
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);

  const isHost = room.host_id === currentPlayerId;
  const categories = Object.keys(WORD_CATEGORIES);

  const copyInviteLink = () => {
    const shareUrl = `${window.location.origin}/?room=${room.code}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCategoryChange = async (newCategory) => {
    if (!isHost) return;
    await supabase
      .from('bluffroom_rooms')
      .update({ category: newCategory })
      .eq('code', room.code);
  };

  const handleStartGame = async () => {
    if (!isHost || players.length < 3) return;
    setStarting(true);

    const words = WORD_CATEGORIES[room.category] || WORD_CATEGORIES.Places;
    const randomWord = words[Math.floor(Math.random() * words.length)];
    const randomImposter = players[Math.floor(Math.random() * players.length)];
    const randomPrompt = DISCUSSION_PROMPTS[Math.floor(Math.random() * DISCUSSION_PROMPTS.length)];

    await supabase
      .from('bluffroom_players')
      .update({ voted_for: null })
      .eq('room_code', room.code);

    await supabase
      .from('bluffroom_rooms')
      .update({
        status: 'playing',
        secret_word: randomWord,
        imposter_id: randomImposter.id,
        current_prompt: randomPrompt,
      })
      .eq('code', room.code);

    setStarting(false);
  };

  return (
    <div className="min-h-screen bg-[#F5EFE6] text-[#2A211C] flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md clay-card p-7">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#7A6B60]">
              Room Code
            </span>
            <div className="flex items-center gap-2.5 mt-1">
              <span className="text-3xl font-mono font-black tracking-widest text-[#F46A4E]">
                {room.code}
              </span>
              <button
                onClick={copyInviteLink}
                className="p-2.5 clay-btn-cream text-[#2A211C] cursor-pointer"
                title="Copy invite link"
              >
                {copied ? <Check className="w-4 h-4 text-[#4B965B] stroke-[2.5]" /> : <Copy className="w-4 h-4 stroke-[2.5]" />}
              </button>
            </div>
          </div>

          <button
            onClick={onLeaveRoom}
            className="p-3 clay-btn-cream text-[#7A6B60] hover:text-[#F46A4E] cursor-pointer"
            title="Leave room"
          >
            <LogOut className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        <div className="mb-6">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-[#7A6B60] mb-2.5">
            Category {isHost ? '(Tap to pick)' : '(Host picks)'}
          </label>
          <div className="flex flex-wrap gap-2.5">
            {categories.map((cat) => {
              const selected = room.category === cat;
              return (
                <button
                  key={cat}
                  disabled={!isHost}
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold transition ${
                    selected
                      ? 'bg-[#F6C85F] text-[#2A211C] shadow-[4px_4px_10px_rgba(246,200,95,0.45),inset_2px_2px_4px_rgba(255,245,214,0.9),inset_-2px_-2px_5px_rgba(204,158,48,0.45)]'
                      : 'clay-pill text-[#6D5F55] hover:text-[#2A211C]'
                  } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-7">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#7A6B60] mb-2.5">
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4 stroke-[2.5]" /> Players ({players.length})
            </span>
            <span>Min. 3</span>
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {players.map((player) => (
              <div
                key={player.id}
                className="flex items-center justify-between px-4 py-3 clay-pill"
              >
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-[#6BB37B] shadow-[inset_1px_1px_2px_rgba(255,255,255,0.8)]" />
                  <span className="font-bold text-[#2A211C]">
                    {player.name}
                    {player.id === currentPlayerId && (
                      <span className="text-xs font-semibold text-[#8C7B6F] ml-1.5">(You)</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {(player.score || 0) > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#3F824E] bg-[#6BB37B]/20 px-2.5 py-1 rounded-xl">
                      <Trophy className="w-3 h-3 stroke-[2.5]" /> {player.score}
                    </span>
                  )}
                  {player.id === room.host_id && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#8E6200] bg-[#F6C85F] px-2.5 py-1 rounded-xl shadow-sm">
                      <Crown className="w-3.5 h-3.5 stroke-[2.5]" /> Host
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {isHost ? (
          <button
            onClick={handleStartGame}
            disabled={players.length < 3 || starting}
            className="w-full py-4 clay-btn-matcha disabled:opacity-45 font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-5 h-5 stroke-[2.5]" />
            {players.length < 3
              ? `Need ${3 - players.length} more player${3 - players.length === 1 ? '' : 's'}`
              : starting
              ? 'Starting...'
              : 'Start Game'}
          </button>
        ) : (
          <div className="text-center py-3.5 clay-pill text-[#7A6B60] font-bold text-sm animate-pulse">
            Waiting for host to start...
          </div>
        )}
      </div>
    </div>
  );
}
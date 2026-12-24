import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Users, Plus, ArrowRight, RotateCcw } from 'lucide-react';

export default function Home({ onJoinRoom }) {
  const initialRoomCode = new URLSearchParams(window.location.search).get('room');
  const lastRoomCode = localStorage.getItem('bluffroom_last_code') || '';

  const [name, setName] = useState(() => localStorage.getItem('bluffroom_last_name') || '');
  const [roomCode, setRoomCode] = useState(() =>
    initialRoomCode ? initialRoomCode.toUpperCase() : ''
  );
  const [mode, setMode] = useState(() => (initialRoomCode ? 'join' : 'menu'));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const generateCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Enter your nickname first!');
    setLoading(true);
    setError('');

    try {
      const code = generateCode();
      localStorage.setItem('bluffroom_last_name', name.trim());

      const { error: roomError } = await supabase
        .from('bluffroom_rooms')
        .insert([{ code, status: 'lobby', category: 'Places' }]);

      if (roomError) throw roomError;

      const { data: playerData, error: playerError } = await supabase
        .from('bluffroom_players')
        .insert([{ room_code: code, name: name.trim(), is_host: true, score: 0 }])
        .select()
        .single();

      if (playerError) throw playerError;

      await supabase
        .from('bluffroom_rooms')
        .update({ host_id: playerData.id })
        .eq('code', code);

      onJoinRoom(code, playerData.id);
    } catch (err) {
      setError(err.message || 'Could not create room.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Enter your nickname first!');
    if (roomCode.trim().length !== 4) return setError('Enter a 4-character room code.');
    setLoading(true);
    setError('');

    try {
      const formattedCode = roomCode.trim().toUpperCase();
      localStorage.setItem('bluffroom_last_name', name.trim());

      const { data: room, error: roomError } = await supabase
        .from('bluffroom_rooms')
        .select('*')
        .eq('code', formattedCode)
        .single();

      if (roomError || !room) {
        throw new Error('Room not found. Double-check the code!');
      }

      const { data: existingPlayers } = await supabase
        .from('bluffroom_players')
        .select('id')
        .eq('room_code', formattedCode);

      const shouldBecomeHost = !room.host_id || !existingPlayers?.some((p) => p.id === room.host_id);

      const { data: playerData, error: playerError } = await supabase
        .from('bluffroom_players')
        .insert([{
          room_code: formattedCode,
          name: name.trim(),
          is_host: shouldBecomeHost,
          score: 0
        }])
        .select()
        .single();

      if (playerError) throw playerError;

      if (shouldBecomeHost) {
        await supabase
          .from('bluffroom_rooms')
          .update({ host_id: playerData.id })
          .eq('code', formattedCode);
      }

      onJoinRoom(formattedCode, playerData.id);
    } catch (err) {
      setError(err.message || 'Could not join room.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5EFE6] text-[#2A211C] flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md clay-card p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-[#F6C85F] text-[#2A211C] shadow-[6px_6px_14px_rgba(246,200,95,0.45),inset_4px_4px_8px_rgba(255,243,204,0.9),inset_-4px_-4px_8px_rgba(209,161,52,0.5)] mb-4">
            <img src="/bluffroom-logo.png" className="w-8 h-8 stroke-[2.5]" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-[#2A211C]">BluffRoom</h1>
          <p className="text-[#7A6B60] text-sm font-medium mt-1.5">
            One secret word. One Imposter. Bluff your way out.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-2xl bg-[#FDE8E4] text-[#C9442A] font-semibold text-sm text-center shadow-inner">
            {error}
          </div>
        )}

        {mode === 'menu' && (
          <div className="space-y-4">
            <button
              onClick={() => setMode('create')}
              className="w-full py-4 px-5 clay-btn-coral font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" /> Create a Room
            </button>
            <button
              onClick={() => setMode('join')}
              className="w-full py-4 px-5 clay-btn-cream font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <Users className="w-5 h-5 stroke-[2.5]" /> Join with Code
            </button>

            {lastRoomCode && (
              <button
                onClick={() => {
                  setRoomCode(lastRoomCode);
                  setMode('join');
                }}
                className="w-full py-3 px-4 clay-pill text-xs font-extrabold text-[#7A6B60] hover:text-[#2A211C] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" /> Rejoin Previous Room ({lastRoomCode})
              </button>
            )}
          </div>
        )}

        {mode === 'create' && (
          <form onSubmit={handleCreateRoom} className="space-y-5">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#7A6B60] mb-2 pl-1">
                Your Nickname
              </label>
              <input
                type="text"
                maxLength={16}
                placeholder="e.g. Alex"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-5 py-3.5 clay-input text-[#2A211C] font-bold placeholder-[#A89A8E] focus:outline-none"
                autoFocus
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 clay-btn-coral disabled:opacity-50 font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? 'Creating...' : 'Create Lobby'} <ArrowRight className="w-5 h-5 stroke-[2.5]" />
            </button>

            <button
              type="button"
              onClick={() => { setMode('menu'); setError(''); }}
              className="w-full text-sm font-bold text-[#7A6B60] hover:text-[#2A211C] py-1 cursor-pointer"
            >
              ← Back
            </button>
          </form>
        )}

        {mode === 'join' && (
          <form onSubmit={handleJoinRoom} className="space-y-5">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#7A6B60] mb-2 pl-1">
                Room Code
              </label>
              <input
                type="text"
                maxLength={4}
                placeholder="ABCD"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                className="w-full px-4 py-3.5 clay-input text-[#2A211C] text-center text-2xl font-mono font-black tracking-widest uppercase placeholder-[#A89A8E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#7A6B60] mb-2 pl-1">
                Your Nickname
              </label>
              <input
                type="text"
                maxLength={16}
                placeholder="e.g. Jordan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-5 py-3.5 clay-input text-[#2A211C] font-bold placeholder-[#A89A8E] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 clay-btn-matcha disabled:opacity-50 font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? 'Joining...' : 'Join Game'} <ArrowRight className="w-5 h-5 stroke-[2.5]" />
            </button>

            <button
              type="button"
              onClick={() => { setMode('menu'); setError(''); }}
              className="w-full text-sm font-bold text-[#7A6B60] hover:text-[#2A211C] py-1 cursor-pointer"
            >
              ← Back
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
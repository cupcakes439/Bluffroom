import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Flame, Send, SkipForward } from 'lucide-react';

export default function LastStand({ room, players, currentPlayerId }) {
  const [guess, setGuess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isImposter = room.imposter_id === currentPlayerId;
  const isHost = room.host_id === currentPlayerId;
  const imposter = players.find((p) => p.id === room.imposter_id);

  const finalizeRound = async (imposterGuessedRight) => {
    setSubmitting(true);

    if (imposterGuessedRight && imposter) {
      await supabase
        .from('bluffroom_players')
        .update({ score: (imposter.score || 0) + 200 })
        .eq('id', imposter.id);

      await supabase
        .from('bluffroom_rooms')
        .update({ status: 'results', imposter_id: room.imposter_id })
        .eq('code', room.code);
    } else {
      const crewPlayers = players.filter((p) => p.id !== room.imposter_id);
      await Promise.all(
        crewPlayers.map((p) =>
          supabase
            .from('bluffroom_players')
            .update({ score: (p.score || 0) + 100 })
            .eq('id', p.id)
        )
      );

      await supabase
        .from('bluffroom_rooms')
        .update({ status: 'results', current_prompt: 'CAUGHT_FAILED_GUESS' })
        .eq('code', room.code);
    }

    setSubmitting(false);
  };

  const handleGuessSubmit = async (e) => {
    e.preventDefault();
    if (!guess.trim() || submitting) return;

    const cleanGuess = guess.trim().toLowerCase();
    const cleanSecret = (room.secret_word || '').trim().toLowerCase();
    const isMatch = cleanGuess === cleanSecret;

    await finalizeRound(isMatch);
  };

  return (
    <div className="min-h-screen bg-[#F5EFE6] text-[#2A211C] flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md clay-card p-7 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-[#F6C85F] text-[#2A211C] shadow-[6px_6px_14px_rgba(246,200,95,0.45),inset_4px_4px_8px_rgba(255,243,204,0.9)] mb-4">
          <Flame className="w-8 h-8 stroke-[2.5]" />
        </div>

        <span className="inline-block px-3 py-1 rounded-full bg-[#F46A4E]/15 text-[#F46A4E] text-xs font-extrabold uppercase tracking-wider mb-2">
          Imposter Caught!
        </span>

        <h2 className="text-2xl font-black text-[#2A211C]">
          {imposter?.name || 'The Imposter'}&apos;s Last Stand
        </h2>

        {isImposter ? (
          <form onSubmit={handleGuessSubmit} className="mt-5 space-y-4 text-left">
            <p className="text-sm font-semibold text-[#7A6B60] text-center">
              They caught you—but if you guess the <span className="text-[#2A211C] font-extrabold">{room.category}</span> secret word right now, <span className="text-[#F46A4E] font-extrabold">you steal the win!</span>
            </p>

            <input
              type="text"
              placeholder="Type your guess..."
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              className="w-full px-5 py-3.5 clay-input text-[#2A211C] text-center text-lg font-extrabold placeholder-[#A89A8E] focus:outline-none"
              autoFocus
            />

            <button
              type="submit"
              disabled={!guess.trim() || submitting}
              className="w-full py-4 clay-btn-coral disabled:opacity-50 font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-5 h-5 stroke-[2.5]" />
              {submitting ? 'Checking...' : 'Lock In Final Guess'}
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <p className="text-sm font-semibold text-[#7A6B60]">
              Stay quiet! <span className="text-[#2A211C] font-extrabold">{imposter?.name}</span> has one shot to guess the secret word and steal the victory...
            </p>

            <div className="py-4 clay-pill text-sm font-extrabold text-[#8E6200] animate-pulse">
              Waiting for {imposter?.name} to type their guess...
            </div>

            {isHost && (
              <button
                onClick={() => finalizeRound(false)}
                disabled={submitting}
                className="w-full py-3 clay-btn-cream text-xs font-extrabold text-[#7A6B60] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" /> Skip Guess (Award Crew Win)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
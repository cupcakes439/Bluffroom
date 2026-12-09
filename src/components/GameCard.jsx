import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Eye, EyeOff, Vote, Sparkles, AlertTriangle } from 'lucide-react';

export default function GameCard({ room, players, currentPlayerId }) {
  const [revealed, setRevealed] = useState(false);
  const [advancing, setAdvancing] = useState(false);

  const isHost = room.host_id === currentPlayerId;
  const isImposter = room.imposter_id === currentPlayerId;

  const handleStartVoting = async () => {
    if (!isHost) return;
    setAdvancing(true);
    await supabase
      .from('bluffroom_rooms')
      .update({ status: 'voting' })
      .eq('code', room.code);
    setAdvancing(false);
  };

  return (
    <div className="min-h-screen bg-[#F5EFE6] text-[#2A211C] flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md clay-card p-7">
        <div className="flex items-center justify-between mb-6">
          <span className="px-3.5 py-1.5 clay-pill text-xs font-extrabold uppercase tracking-wider text-[#7A6B60]">
            Category: {room.category}
          </span>
          <span className="text-xs font-mono font-black text-[#F46A4E]">
            #{room.code}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setRevealed((prev) => !prev)}
          className={`w-full min-h-[240px] p-6 rounded-[2rem] flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer mb-6 ${
            !revealed
              ? 'bg-[#F3ECE1] shadow-[10px_10px_20px_rgba(182,166,148,0.35),inset_5px_5px_10px_rgba(255,255,255,0.95),inset_-5px_-5px_12px_rgba(206,192,176,0.45)]'
              : isImposter
              ? 'bg-[#F46A4E] text-[#FFFDF9] shadow-[10px_12px_24px_rgba(244,106,78,0.4),inset_5px_5px_10px_rgba(255,166,146,0.75),inset_-5px_-6px_12px_rgba(196,65,39,0.55)]'
              : 'bg-[#6BB37B] text-[#FFFDF9] shadow-[10px_12px_24px_rgba(107,179,123,0.4),inset_5px_5px_10px_rgba(164,224,177,0.75),inset_-5px_-6px_12px_rgba(68,134,83,0.55)]'
          }`}
        >
          {!revealed ? (
            <>
              <div className="w-14 h-14 rounded-2xl bg-[#FFFDF9] flex items-center justify-center text-[#2A211C] shadow-sm mb-3">
                <Eye className="w-7 h-7 stroke-[2.5]" />
              </div>
              <p className="text-lg font-black text-[#2A211C]">Tap to Reveal Role</p>
              <p className="text-xs font-semibold text-[#7A6B60] mt-1">
                Make sure nobody is peeking at your screen
              </p>
            </>
          ) : isImposter ? (
            <>
              <div className="w-14 h-14 rounded-2xl bg-[#FFFDF9]/20 flex items-center justify-center mb-3">
                <AlertTriangle className="w-8 h-8 stroke-[2.5]" />
              </div>
              <span className="text-xs font-extrabold uppercase tracking-widest opacity-90">
                Secret Role
              </span>
              <h2 className="text-3xl font-black tracking-tight mt-1">
                YOU ARE THE IMPOSTER
              </h2>
              <p className="text-xs font-semibold opacity-90 mt-2 max-w-xs">
                Listen closely, blend in, and figure out the secret word without getting caught!
              </p>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-2xl bg-[#FFFDF9]/20 flex items-center justify-center mb-3">
                <Sparkles className="w-8 h-8 stroke-[2.5]" />
              </div>
              <span className="text-xs font-extrabold uppercase tracking-widest opacity-90">
                The Secret Word Is
              </span>
              <h2 className="text-3xl font-black tracking-tight mt-1">
                {room.secret_word}
              </h2>
              <p className="text-xs font-semibold opacity-90 mt-2 max-w-xs">
                Give subtle clues to prove you know it—don&apos;t make it obvious for the Imposter!
              </p>
            </>
          )}

          {revealed && (
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold opacity-85 bg-black/10 px-3 py-1 rounded-full">
              <EyeOff className="w-3.5 h-3.5" /> Tap again to hide
            </div>
          )}
        </button>

        <div className="p-4 clay-pill mb-6">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#7A6B60] mb-1">
            How to Play This Round
          </p>
          <p className="text-sm font-semibold text-[#2A211C] leading-relaxed">
            Go around the room ({players.length} players) and each say one word or answer one question about the secret word. When ready, start the vote!
          </p>
        </div>

        {isHost ? (
          <button
            onClick={handleStartVoting}
            disabled={advancing}
            className="w-full py-4 clay-btn-coral font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <Vote className="w-5 h-5 stroke-[2.5]" />
            {advancing ? 'Opening Ballot...' : 'Call a Vote'}
          </button>
        ) : (
          <div className="text-center py-3.5 clay-pill text-[#7A6B60] font-bold text-sm">
            Discuss now! Host will open voting when ready.
          </div>
        )}
      </div>
    </div>
  );
}
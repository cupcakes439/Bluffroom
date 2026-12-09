import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { CheckCircle2, Fingerprint, Eye } from 'lucide-react';

export default function Voting({ room, players, currentPlayerId }) {
  const [submitting, setSubmitting] = useState(false);

  const isHost = room.host_id === currentPlayerId;
  const currentPlayer = players.find((p) => p.id === currentPlayerId);
  const myVote = currentPlayer?.voted_for || null;
  const totalVotes = players.filter((p) => Boolean(p.voted_for)).length;

  const handleVote = async (targetId) => {
    if (targetId === currentPlayerId || submitting) return;
    setSubmitting(true);

    await supabase
      .from('bluffroom_players')
      .update({ voted_for: targetId })
      .eq('id', currentPlayerId);

    setSubmitting(false);
  };

  const handleRevealResults = async () => {
    if (!isHost) return;

    const voteCounts = {};
    players.forEach((p) => {
      if (p.voted_for) {
        voteCounts[p.voted_for] = (voteCounts[p.voted_for] || 0) + 1;
      }
    });

    let maxVotes = 0;
    let mostVotedIds = [];
    Object.entries(voteCounts).forEach(([id, count]) => {
      if (count > maxVotes) {
        maxVotes = count;
        mostVotedIds = [id];
      } else if (count === maxVotes) {
        mostVotedIds.push(id);
      }
    });

    const imposterCaught =
      mostVotedIds.length === 1 && mostVotedIds[0] === room.imposter_id;

    if (imposterCaught) {
      await supabase
        .from('bluffroom_rooms')
        .update({ status: 'last_stand' })
        .eq('code', room.code);
    } else {
      const imposter = players.find((p) => p.id === room.imposter_id);
      if (imposter) {
        await supabase
          .from('bluffroom_players')
          .update({ score: (imposter.score || 0) + 200 })
          .eq('id', imposter.id);
      }

      await supabase
        .from('bluffroom_rooms')
        .update({ status: 'results' })
        .eq('code', room.code);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5EFE6] text-[#2A211C] flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md clay-card p-7">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-3xl bg-[#F46A4E] text-[#FFFDF9] shadow-[6px_6px_14px_rgba(244,106,78,0.4),inset_3px_3px_6px_rgba(255,166,146,0.75)] mb-3">
            <Fingerprint className="w-7 h-7 stroke-[2.5]" />
          </div>
          <h2 className="text-2xl font-black text-[#2A211C]">Who is the Imposter?</h2>
          <p className="text-xs font-bold text-[#7A6B60] mt-1">
            {totalVotes} of {players.length} votes locked in
          </p>
        </div>

        <div className="space-y-3 mb-7">
          {players.map((player) => {
            const isMe = player.id === currentPlayerId;
            const isSelected = myVote === player.id;
            const hasVoted = Boolean(player.voted_for);

            return (
              <button
                key={player.id}
                disabled={isMe || submitting}
                onClick={() => handleVote(player.id)}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl font-bold transition ${
                  isMe
                    ? 'clay-pill opacity-55 cursor-not-allowed'
                    : isSelected
                    ? 'bg-[#F46A4E] text-[#FFFDF9] shadow-[6px_8px_16px_rgba(244,106,78,0.35),inset_3px_3px_6px_rgba(255,166,146,0.75)] cursor-pointer'
                    : 'clay-btn-cream hover:scale-[1.01] cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-base">
                    {player.name} {isMe && <span className="text-xs opacity-75">(You)</span>}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {hasVoted && (
                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-[#6BB37B]/20 text-[#3F824E]'
                      }`}
                    >
                      Voted
                    </span>
                  )}
                  {isSelected && <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />}
                </div>
              </button>
            );
          })}
        </div>

        {isHost ? (
          <button
            onClick={handleRevealResults}
            className="w-full py-4 clay-btn-matcha font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <Eye className="w-5 h-5 stroke-[2.5]" />
            Lock Votes &amp; Reveal ({totalVotes}/{players.length})
          </button>
        ) : (
          <div className="text-center py-3.5 clay-pill text-[#7A6B60] font-bold text-sm">
            {myVote ? 'Vote locked! Waiting for host to reveal...' : 'Tap a suspect above to cast your vote'}
          </div>
        )}
      </div>
    </div>
  );
}
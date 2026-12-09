import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Trophy, Skull, RotateCcw, LogOut } from 'lucide-react';

export default function Results({ room, players, currentPlayerId, onLeaveRoom }) {
  const [resetting, setResetting] = useState(false);

  const isHost = room.host_id === currentPlayerId;
  const imposter = players.find((p) => p.id === room.imposter_id);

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

  const votedOutImposter =
    mostVotedIds.length === 1 && mostVotedIds[0] === room.imposter_id;

  const imposterStoleWin =
    votedOutImposter && room.current_prompt !== 'CAUGHT_FAILED_GUESS';

  const crewWon = votedOutImposter && !imposterStoleWin;

  const sortedPlayers = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));

  const handlePlayAgain = async () => {
    if (!isHost) return;
    setResetting(true);

    await supabase
      .from('bluffroom_players')
      .update({ voted_for: null })
      .eq('room_code', room.code);

    await supabase
      .from('bluffroom_rooms')
      .update({
        status: 'lobby',
        secret_word: null,
        imposter_id: null,
        current_prompt: null,
      })
      .eq('code', room.code);

    setResetting(false);
  };

  return (
    <div className="min-h-screen bg-[#F5EFE6] text-[#2A211C] flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md clay-card p-7">
        <div className="text-center mb-6">
          <div
            className={`inline-flex items-center justify-center w-16 h-16 rounded-3xl mb-3 text-[#FFFDF9] ${
              crewWon
                ? 'bg-[#6BB37B] shadow-[6px_8px_16px_rgba(107,179,123,0.4),inset_3px_3px_6px_rgba(164,224,177,0.75)]'
                : 'bg-[#F46A4E] shadow-[6px_8px_16px_rgba(244,106,78,0.4),inset_3px_3px_6px_rgba(255,166,146,0.75)]'
            }`}
          >
            {crewWon ? (
              <Trophy className="w-8 h-8 stroke-[2.5]" />
            ) : (
              <Skull className="w-8 h-8 stroke-[2.5]" />
            )}
          </div>

          <h2 className="text-3xl font-black text-[#2A211C]">
            {crewWon ? 'Crew Wins!' : imposterStoleWin ? 'Imposter Stole It!' : 'Imposter Wins!'}
          </h2>
          <p className="text-sm font-semibold text-[#7A6B60] mt-1">
            {crewWon
              ? 'Caught red-handed and missed the final guess!'
              : imposterStoleWin
              ? 'Caught in the vote, but guessed the secret word!'
              : 'The Imposter survived the vote!'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="p-4 clay-pill text-center">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B60]">
              The Imposter
            </span>
            <span className="block text-lg font-black text-[#F46A4E] mt-1 truncate">
              {imposter?.name || 'Unknown'}
            </span>
          </div>

          <div className="p-4 clay-pill text-center">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#7A6B60]">
              Secret Word
            </span>
            <span className="block text-lg font-black text-[#3F824E] mt-1 truncate">
              {room.secret_word}
            </span>
          </div>
        </div>

        <div className="mb-7">
          <span className="block text-xs font-extrabold uppercase tracking-wider text-[#7A6B60] mb-2.5">
            Leaderboard &amp; Votes
          </span>
          <div className="space-y-2">
            {sortedPlayers.map((player) => {
              const count = voteCounts[player.id] || 0;
              const isTheImposter = player.id === room.imposter_id;

              return (
                <div
                  key={player.id}
                  className="flex items-center justify-between px-4 py-3 clay-pill"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#2A211C]">{player.name}</span>
                    {isTheImposter && (
                      <span className="text-[11px] font-extrabold bg-[#F46A4E] text-white px-2 py-0.5 rounded-lg">
                        Imposter
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-[#7A6B60]">
                      {count} {count === 1 ? 'vote' : 'votes'}
                    </span>
                    <span className="text-xs font-black text-[#3F824E] bg-[#6BB37B]/20 px-2.5 py-1 rounded-xl">
                      {player.score || 0} pts
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          {isHost ? (
            <button
              onClick={handlePlayAgain}
              disabled={resetting}
              className="w-full py-4 clay-btn-coral font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5 stroke-[2.5]" />
              {resetting ? 'Resetting...' : 'Next Round'}
            </button>
          ) : (
            <div className="text-center py-3.5 clay-pill text-[#7A6B60] font-bold text-sm">
              Waiting for host to start next round...
            </div>
          )}

          <button
            onClick={onLeaveRoom}
            className="w-full py-3.5 clay-btn-cream font-extrabold text-sm text-[#7A6B60] hover:text-[#2A211C] flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4 stroke-[2.5]" /> Leave Room
          </button>
        </div>
      </div>
    </div>
  );
}
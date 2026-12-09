import { useState, useEffect, useCallback } from 'react';
import { supabase } from './lib/supabase';
import Home from './components/Home';
import Lobby from './components/Lobby';
import GameCard from './components/GameCard';
import Voting from './components/Voting';
import Results from './components/Results';

export default function App() {
  const [roomCode, setRoomCode] = useState(() => sessionStorage.getItem('bluffroom_code') || '');
  const [playerId, setPlayerId] = useState(() => sessionStorage.getItem('bluffroom_player_id') || '');
  const [room, setRoom] = useState(null);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(Boolean(roomCode));

  const handleLeaveRoom = useCallback(async () => {
    if (playerId) {
      await supabase.from('bluffroom_players').delete().eq('id', playerId);
    }
    sessionStorage.removeItem('bluffroom_code');
    sessionStorage.removeItem('bluffroom_player_id');
    window.history.replaceState({}, '', '/');
    setRoomCode('');
    setPlayerId('');
    setRoom(null);
    setPlayers([]);
  }, [playerId]);

  const handleJoinRoom = (code, id) => {
    sessionStorage.setItem('bluffroom_code', code);
    sessionStorage.setItem('bluffroom_player_id', id);
    window.history.replaceState({}, '', `/?room=${code}`);
    setRoomCode(code);
    setPlayerId(id);
  };

  useEffect(() => {
    if (!roomCode) return;

    let active = true;

    const loadRoomData = async () => {
      const { data: roomData, error: roomErr } = await supabase
        .from('bluffroom_rooms')
        .select('*')
        .eq('code', roomCode)
        .single();

      if (!active) return;

      if (roomErr || !roomData) {
        handleLeaveRoom();
        setLoading(false);
        return;
      }

      const { data: playersData } = await supabase
        .from('bluffroom_players')
        .select('*')
        .eq('room_code', roomCode)
        .order('created_at', { ascending: true });

      if (!active) return;

      setRoom(roomData);
      setPlayers(playersData || []);
      setLoading(false);
    };

    loadRoomData();

    const channel = supabase
      .channel(`bluffroom-${roomCode}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bluffroom_rooms', filter: `code=eq.${roomCode}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            handleLeaveRoom();
          } else {
            setRoom(payload.new);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bluffroom_players', filter: `room_code=eq.${roomCode}` },
        async () => {
          const { data } = await supabase
            .from('bluffroom_players')
            .select('*')
            .eq('room_code', roomCode)
            .order('created_at', { ascending: true });
          if (active && data) setPlayers(data);
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [roomCode, handleLeaveRoom]);

  if (!roomCode || !playerId) {
    return <Home onJoinRoom={handleJoinRoom} />;
  }

  if (loading || !room) {
    return (
      <div className="min-h-screen bg-[#F5EFE6] text-[#7A6B60] font-bold flex items-center justify-center">
        Connecting to room...
      </div>
    );
  }

  if (room.status === 'lobby') {
    return (
      <Lobby
        room={room}
        players={players}
        currentPlayerId={playerId}
        onLeaveRoom={handleLeaveRoom}
      />
    );
  }

  if (room.status === 'playing') {
    return (
      <GameCard
        room={room}
        players={players}
        currentPlayerId={playerId}
      />
    );
  }

  if (room.status === 'voting') {
    return (
      <Voting
        room={room}
        players={players}
        currentPlayerId={playerId}
      />
    );
  }

  return (
    <Results
      room={room}
      players={players}
      currentPlayerId={playerId}
      onLeaveRoom={handleLeaveRoom}
    />
  );
}
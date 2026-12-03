"use client";

import {
  ArrowUpRight,
  Flag,
  Hash,
  Plus,
  Radio,
  RefreshCw,
  Swords,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, type LobbySnapshot } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { getSocket } from "@/lib/socket";

type SearchStatus = "connecting" | "waiting" | "cancelling" | "matched";

const searchMessages: Record<SearchStatus, string> = {
  connecting: "Connecting to matchmaking…",
  waiting: "Looking for an opponent…",
  cancelling: "Cancelling search…",
  matched: "Match found. Opening your room…",
};

export default function Multiplayer() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [code, setCode] = useState("");
  const [ranked, setRanked] = useState(false);
  const [publicRoom, setPublicRoom] = useState(false);
  const [browse, setBrowse] = useState<{
    lobbies: LobbySnapshot[];
    total: number;
  } | null>(null);
  const [browseError, setBrowseError] = useState("");
  const [browseRequest, setBrowseRequest] = useState({ page: 0 });
  const browsePage = browseRequest.page;
  const pageSize = 8;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState<SearchStatus | null>(null);
  const matchedLobby = useRef<string | null>(null);
  const searching = search !== null;
  const userId = session?.user.id;
  const roomControlsDisabled = busy || searching || !session;

  const openMatch = useCallback(
    (lobbyId: string) => {
      if (matchedLobby.current) return;
      matchedLobby.current = lobbyId;
      setSearch("matched");
      router.push(`/lobby/${lobbyId}`);
    },
    [router],
  );

  useEffect(() => {
    if (!searching || !userId) return;
    const socket = getSocket();
    let mounted = true;

    const fail = (message: string) => {
      if (!mounted || matchedLobby.current) return;
      setSearch(null);
      setError(message);
    };
    const joined = () => {
      socket.timeout(8000).emit("matchmaking:join", null, (err, response) => {
        if (!mounted) return;
        if (err) fail("Matchmaking did not respond. Please try again.");
        else if (!response.ok) fail(response.error.message);
        else if (response.data.lobbyId) openMatch(response.data.lobbyId);
        else
          setSearch((current) =>
            current === "connecting" ? "waiting" : current,
          );
      });
    };
    const matched = ({ lobbyId }: { lobbyId: string }) => openMatch(lobbyId);
    const disconnected = () =>
      fail("Matchmaking disconnected. Search again to rejoin.");
    const connectionError = (err: Error) =>
      fail(
        err.message === "unauthorized"
          ? "Log in to use matchmaking."
          : "Could not connect to matchmaking. Please try again.",
      );

    socket.on("connect", joined);
    socket.on("matchmaking:matched", matched);
    socket.on("disconnect", disconnected);
    socket.on("connect_error", connectionError);
    if (socket.connected) joined();
    else socket.connect();

    return () => {
      mounted = false;
      socket.off("connect", joined);
      socket.off("matchmaking:matched", matched);
      socket.off("disconnect", disconnected);
      socket.off("connect_error", connectionError);
      socket.disconnect();
    };
  }, [openMatch, searching, userId]);

  function startSearch() {
    if (roomControlsDisabled) return;
    matchedLobby.current = null;
    setError("");
    setSearch("connecting");
  }

  function cancelSearch() {
    const socket = getSocket();
    if (!socket.connected) {
      socket.disconnect();
      setSearch(null);
      return;
    }

    setSearch("cancelling");
    socket.timeout(5000).emit("matchmaking:cancel", null, (err, response) => {
      if (matchedLobby.current || !socket.connected) return;
      if (!err && response.ok && response.data.lobbyId) {
        openMatch(response.data.lobbyId);
      } else {
        setSearch(null);
      }
    });
  }

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    setBrowseError("");
    api<{ lobbies: LobbySnapshot[]; total: number }>(
      `/lobbies?status=in_lobby&limit=${pageSize}&offset=${browseRequest.page * pageSize}`,
      { signal: controller.signal },
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        if (browseRequest.page > 0 && result.lobbies.length === 0)
          setBrowseRequest({ page: browseRequest.page - 1 });
        else setBrowse(result);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setBrowseError(
            "Could not load public rooms. Try refreshing the list.",
          );
      });
    return () => controller.abort();
  }, [browseRequest, userId]);

  async function enter(joinCode?: string) {
    if (
      !session ||
      roomControlsDisabled ||
      (joinCode !== undefined && joinCode.length !== 6)
    )
      return;
    setBusy(true);
    setError("");
    try {
      const { lobby } = await api<{ lobby: LobbySnapshot }>(
        joinCode ? "/lobbies/join" : "/lobbies",
        {
          method: "POST",
          body: JSON.stringify(
            joinCode
              ? { code: joinCode }
              : {
                  visibility: publicRoom ? "public" : "private",
                  rated: ranked,
                  maxPlayers: 8,
                  promptLength: "short",
                },
          ),
        },
      );
      router.push(`/lobby/${lobby.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? "Could not connect to the game server. Please try again."
          : (err as { message: string }).message,
      );
      setBusy(false);
    }
  }
  return (
    <main className="pit-shell race-shell">
      <div className="race-heading">
        <p className="pit-label">
          <Flag size={16} /> LIVE MULTIPLAYER
        </p>
        <h1>
          Race lobby<span>.</span>
        </h1>
        <p className="intro">
          Find an opponent, host your friends, or join an open room.
        </p>
      </div>
      {!session && !isPending && (
        <section
          className="mp-panel account-gate"
          aria-labelledby="race-gate-title"
        >
          <div>
            <h2 id="race-gate-title">An account is required to race</h2>
            <p>Sign up or log in to find a match or race with friends.</p>
          </div>
          <div className="account-gate-actions">
            <Link href="/signup?next=/multiplayer" className="mp-primary">
              Sign up
            </Link>
            <Link href="/login?next=/multiplayer" className="mp-secondary">
              Log in
            </Link>
          </div>
        </section>
      )}
      <div className="mp-entry-grid">
        <section className="mp-panel mp-matchmaking">
          <span className="race-card-icon">
            <Swords size={22} />
          </span>
          <h2>Ranked matchmaking</h2>
          <p>Race one-on-one against a player with a similar Typing Rating.</p>
          <output>{search && searchMessages[search]}</output>
          {searching ? (
            <button
              type="button"
              className="mp-primary"
              onClick={cancelSearch}
              disabled={
                !session || search === "cancelling" || search === "matched"
              }
            >
              Cancel search
            </button>
          ) : (
            <button
              type="button"
              className="mp-primary"
              onClick={startSearch}
              disabled={roomControlsDisabled}
            >
              Find a match
            </button>
          )}
        </section>
        <section className="mp-panel">
          <span className="race-card-icon">
            <Plus size={22} />
          </span>
          <h2>Create a room</h2>
          <p>Host a race for up to eight players.</p>
          <label className="mp-ranked-toggle">
            <input
              type="checkbox"
              checked={ranked}
              onChange={(event) => setRanked(event.target.checked)}
              disabled={roomControlsDisabled}
            />{" "}
            Ranked race <span>affects Typing Rating</span>
          </label>
          <label className="mp-ranked-toggle">
            <input
              type="checkbox"
              checked={publicRoom}
              disabled={roomControlsDisabled}
              onChange={(event) => setPublicRoom(event.target.checked)}
            />
            List in public rooms
          </label>
          <button
            type="button"
            className="mp-primary"
            disabled={roomControlsDisabled}
            onClick={() => enter()}
          >
            {busy ? "Connecting…" : "Create a room"}
          </button>
        </section>
        <section className="mp-panel">
          <span className="race-card-icon">
            <Hash size={22} />
          </span>
          <h2>Join by code</h2>
          <p>
            Have an invite? Enter the six-character room code to join your
            friends.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void enter(code);
            }}
          >
            <label className="sr-only" htmlFor="room-code">
              Room code
            </label>
            <div className="mp-join">
              <input
                id="room-code"
                value={code}
                onChange={(event) =>
                  setCode(
                    event.target.value.toUpperCase().replace(/[^A-Z2-9]/g, ""),
                  )
                }
                maxLength={6}
                placeholder="ABC234"
                required
                autoComplete="off"
                disabled={roomControlsDisabled}
              />
              <button
                type="submit"
                className="mp-primary"
                disabled={roomControlsDisabled || code.length !== 6}
              >
                Join
              </button>
            </div>
          </form>
        </section>
      </div>
      {error && (
        <p className="mp-error" role="alert">
          {error}
        </p>
      )}
      {session && (
        <section
          className="mp-panel public-rooms"
          aria-labelledby="public-rooms-title"
        >
          <div className="public-heading">
            <h2 id="public-rooms-title">
              <Radio size={19} /> Public rooms{" "}
              {browse && <small>{browse.total}</small>}
            </h2>
            <button
              className="mp-secondary"
              type="button"
              onClick={() => setBrowseRequest({ page: browsePage })}
            >
              <RefreshCw size={14} /> Refresh rooms
            </button>
          </div>
          {browseError && (
            <p className="mp-error" role="alert">
              {browseError}
            </p>
          )}
          {!browse && !browseError && <output>Loading rooms…</output>}
          {browse &&
            (browse.lobbies.length ? (
              <ul className="public-room-list">
                {browse.lobbies.map((room) => (
                  <li key={room.id}>
                    <span>
                      <strong>{room.name}</strong>
                      <small className="mp-muted">
                        {room.rated ? "Ranked" : "Casual"} · {room.promptLength}{" "}
                        passage
                      </small>
                    </span>
                    <span className="room-capacity">
                      <UsersRound size={15} /> {room.playerCount}/
                      {room.maxPlayers}
                    </span>
                    <button
                      className="mp-secondary"
                      type="button"
                      onClick={() => enter(room.code)}
                      disabled={roomControlsDisabled}
                    >
                      {room.playerCount >= room.maxPlayers
                        ? "Spectate"
                        : "Join"}{" "}
                      <ArrowUpRight size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                No open public rooms right now. Create one to get a race
                started.
              </p>
            ))}
          {browse && (browsePage > 0 || browse.total > pageSize) && (
            <div className="room-pagination">
              <button
                className="mp-secondary"
                type="button"
                onClick={() => setBrowseRequest({ page: browsePage - 1 })}
                disabled={browsePage === 0}
              >
                Previous
              </button>
              <button
                className="mp-secondary"
                type="button"
                onClick={() => setBrowseRequest({ page: browsePage + 1 })}
                disabled={(browsePage + 1) * pageSize >= browse.total}
              >
                Next
              </button>
            </div>
          )}
        </section>
      )}
    </main>
  );
}

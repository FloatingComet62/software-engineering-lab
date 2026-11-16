"use client";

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

  async function enter(join: boolean) {
    if (!session || roomControlsDisabled || (join && code.length !== 6)) return;
    setBusy(true);
    setError("");
    try {
      const { lobby } = await api<{ lobby: LobbySnapshot }>(
        join ? "/lobbies/join" : "/lobbies",
        {
          method: "POST",
          body: JSON.stringify(
            join
              ? { code }
              : {
                  name: `${session.user.name}'s room`,
                  visibility: "private",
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
    <main className="mp-entry">
      <div className="eyebrow">BETTER TOGETHER</div>
      <h1>
        A little friendly <span>competition.</span>
      </h1>
      <p className="intro">Same words. Same countdown. Your own rhythm.</p>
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
          <h2>Create a room</h2>
          <p>
            Create a private room for up to eight players. Share the code and
            race together.
          </p>
          <label className="mp-ranked-toggle">
            <input
              type="checkbox"
              checked={ranked}
              onChange={(event) => setRanked(event.target.checked)}
              disabled={roomControlsDisabled}
            />{" "}
            Ranked race <span>affects Typing Rating</span>
          </label>
          <button
            type="button"
            className="mp-primary"
            disabled={roomControlsDisabled}
            onClick={() => enter(false)}
          >
            {busy ? "Connecting…" : "Create a room"}
          </button>
        </section>
        <section className="mp-panel">
          <h2>Join a room</h2>
          <p>
            Have an invite? Enter the six-character room code to join your
            friends.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void enter(true);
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
      <p className="keyboard-hint">
        ready up · race the same passage · climb the standings · do it again
      </p>
    </main>
  );
}

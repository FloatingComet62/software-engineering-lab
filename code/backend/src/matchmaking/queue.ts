import { config } from "../lib/config";
import { ApiError, replyWith } from "../lib/errors";
import { createMatchLobby } from "../lobby/service";
import { getRating } from "../rating/repo";
import type { RealtimeSocket } from "../realtime/io";

type Search = { socket: RealtimeSocket; lobbyId: string | null };

export function createMatchmakingQueue() {
  const searches = new Map<string, Search>();

  return function registerMatchmaking(socket: RealtimeSocket) {
    const user = socket.data.user;

    socket.on("matchmaking:join", (_payload, ack) =>
      replyWith(ack, () => {
        const existing = searches.get(user.id);
        if (existing) {
          if (existing.socket !== socket) {
            throw ApiError.conflict(
              "matchmaking_already_active",
              "Matchmaking is already active in another tab.",
            );
          }
          return { lobbyId: existing.lobbyId };
        }

        const { rating } = getRating(user.id);
        let opponent: Search | undefined;
        let closestGap = Infinity;
        // Map iteration preserves arrival order when rating gaps tie.
        for (const [opponentId, search] of searches) {
          if (search.lobbyId || !search.socket.connected) continue;
          const gap = Math.abs(rating - getRating(opponentId).rating);
          if (gap <= config.matchmaking.maxRatingGap && gap < closestGap) {
            opponent = search;
            closestGap = gap;
            if (gap === 0) break;
          }
        }

        const lobbyId = opponent
          ? createMatchLobby(opponent.socket.data.user, user)
          : null;
        // Reserve the pair synchronously so a second join cannot reuse either seat.
        searches.set(user.id, { socket, lobbyId });
        if (opponent && lobbyId) {
          opponent.lobbyId = lobbyId;
          opponent.socket.emit("matchmaking:matched", { lobbyId });
        }
        return { lobbyId };
      }),
    );

    socket.on("matchmaking:cancel", (_payload, ack) =>
      replyWith(ack, () => {
        const search = searches.get(user.id);
        if (search?.socket !== socket) return { lobbyId: null };
        if (!search.lobbyId) searches.delete(user.id);
        return { lobbyId: search.lobbyId };
      }),
    );

    socket.on("disconnect", () => {
      if (searches.get(user.id)?.socket === socket) searches.delete(user.id);
    });
  };
}

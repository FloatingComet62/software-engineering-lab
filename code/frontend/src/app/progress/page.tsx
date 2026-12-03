"use client";

import { Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type ApiErrorBody, api } from "@/lib/api";

type Rating = {
  rating: number;
  tier: string;
  races: number;
  wins: number;
  provisional: boolean;
  placementRemaining: number;
};
type RatedRun = {
  raceId: string;
  date: number;
  rating: number;
  change: number;
};
type Profile = Rating & { recentRaces?: RatedRun[] };
type Leader = Rating & { rank: number; userId: string; name: string };

export default function ProgressPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [error, setError] = useState<Partial<ApiErrorBody> | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      api<{ profile: Profile }>("/profile", { signal }),
      api<{ players: Leader[] }>("/profile/leaderboard", { signal }),
    ])
      .then(([data, board]) => {
        if (signal.aborted) return;
        setProfile(data.profile);
        setLeaders(board.players);
      })
      .catch((err: Partial<ApiErrorBody>) => {
        if (!signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, []);
  return (
    <main className="mp-room account-main">
      <div className="race-heading">
        <p className="pit-label">
          <Trophy size={16} /> RANKED RACING
        </p>
        <h1>
          Standings<span>.</span>
        </h1>
        <p className="intro">Track your rating and see who leads the club.</p>
      </div>
      {error?.code === "unauthorized" ? (
        <section
          className="mp-panel account-gate"
          aria-labelledby="progress-gate-title"
        >
          <div>
            <h2 id="progress-gate-title">Log in to see your progress</h2>
            <p>
              View your Typing Rating, ranked race stats, and the leaderboard.
            </p>
          </div>
          <div className="account-gate-actions">
            <Link href="/signup?next=/progress" className="mp-primary">
              Sign up
            </Link>
            <Link href="/login?next=/progress" className="mp-secondary">
              Log in
            </Link>
          </div>
        </section>
      ) : (
        error && (
          <p className="mp-error" role="alert">
            {error.message ?? "Could not load your rating. Please try again."}
          </p>
        )
      )}
      {!profile && !error && (
        <output className="intro">Loading your rating…</output>
      )}
      {profile && (
        <>
          <section className="mp-panel rating-hero">
            <div>
              <span className="mp-overline">TYPING RATING</span>
              <div className="rating-number">{profile.rating}</div>
              <span className="rating-tier">
                {profile.tier}
                {profile.provisional ? " · provisional" : ""}
              </span>
            </div>
            <div className="rating-summary">
              <div>
                <strong>{profile.races}</strong>
                <span>ranked races</span>
              </div>
              <div>
                <strong>{profile.wins}</strong>
                <span>wins</span>
              </div>
            </div>
          </section>
          <p className="intro rating-help">
            {profile.provisional
              ? `${profile.placementRemaining} more ranked races to establish your rating and appear on the leaderboard.`
              : "Your rating reflects how you perform against other typists."}
          </p>
          <Link href="/multiplayer" className="mp-primary">
            Play a ranked race
          </Link>
          {Boolean(profile.recentRaces?.length) && (
            <section className="mp-panel rating-board">
              <h2>Recent ranked races</h2>
              <table className="mp-results">
                <thead>
                  <tr>
                    <th scope="col">Played</th>
                    <th scope="col">Change</th>
                    <th scope="col">Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.recentRaces?.map((run) => (
                    <tr key={run.raceId}>
                      <td>
                        {new Date(run.date).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                      <td
                        className={
                          run.change < 0 ? "rating-loss" : "rating-gain"
                        }
                      >
                        {run.change > 0 ? "+" : ""}
                        {run.change}
                      </td>
                      <td>{run.rating}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          <section className="mp-panel rating-board">
            <span className="mp-overline">THE LEADERBOARD</span>
            <h2>Ranked leaderboard</h2>
            <p>
              Established typists with at least 10 rated races. Updated after
              every ranked race.
            </p>
            {leaders.length ? (
              <div className="mp-results-scroll">
                <table className="mp-results">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Typist</th>
                      <th>Rating</th>
                      <th>Tier</th>
                      <th>Wins</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaders.map((leader) => (
                      <tr key={leader.userId}>
                        <td>#{leader.rank}</td>
                        <td>{leader.name}</td>
                        <td>{leader.rating}</td>
                        <td>{leader.tier}</td>
                        <td>{leader.wins}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="keyboard-hint">
                The starting line is open. Complete 10 rated races to earn your
                spot.
              </p>
            )}
          </section>
        </>
      )}
      <section className="rating-explainer">
        <h2>Skill, relative to the competition.</h2>
        <p>
          Everyone starts at 1000. Beat stronger opponents to earn more; losses
          against stronger typists cost less. Multiplayer races average your
          result against each opponent, with up to 32 points changing hands per
          race. Finishers beat non-finishers; non-finishers tie with each other.
        </p>
        <p>
          Friendly races and solo practice don’t affect your rating. Cancelled
          races, races without a finisher, and races with fair-play flags are
          unrated. Ratings measure competitive results, rather than a fixed
          words-per-minute target.
        </p>
        <p className="mp-muted">
          Bronze &lt;1000 · Silver 1000 · Gold 1200 · Platinum 1400 · Diamond
          1600 · Master 1800
        </p>
      </section>
    </main>
  );
}

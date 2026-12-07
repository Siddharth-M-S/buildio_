"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { useMutation, useQuery } from "convex/react";
import { CalendarDays, Check, Eye, Gift, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

function formatExchangeDate(date: string) {
  // Exchange dates are stored as UTC calendar dates. Use noon UTC so displaying
  // the date never rolls back to the previous day in western time zones.
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

function utcToday() {
  return new Date().toISOString().slice(0, 10);
}

export function ExchangeDetails({
  roomCode,
  userToken,
  isHost,
}: Readonly<{ roomCode: string; userToken: string; isHost: boolean }>) {
  const [dateDraft, setDateDraft] = useState<string>();
  const [today, setToday] = useState(utcToday);
  const [saving, setSaving] = useState(false);
  const details = useQuery(api.santaExchange.get, {
    roomCode,
    userToken,
    today,
  });
  const setDate = useMutation(api.santaExchange.setDate);

  const dateInput = dateDraft ?? details?.date ?? "";

  useEffect(() => {
    const interval = window.setInterval(() => setToday(utcToday()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  async function saveDate(value = dateInput) {
    setSaving(true);
    try {
      await setDate({ roomCode, userToken, date: value || undefined });
      setDateDraft(undefined);
      toast.success(value ? "Exchange date saved" : "Exchange date cleared");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save the exchange date"));
    } finally {
      setSaving(false);
    }
  }

  const progress = details?.progress ?? [];
  const wishlistsComplete = progress.filter((member) => member.wishlist).length;
  const matchesViewed = progress.filter((member) => member.viewed).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-primary">
          <CalendarDays className="size-5" />
          Exchange details
        </CardTitle>
        <CardDescription>
          {details?.date
            ? `Exchange date: ${formatExchangeDate(details.date)} (UTC)`
            : "The exchange date hasn’t been set yet."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {details?.reminder && (
          <p
            role="status"
            className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm"
          >
            {details.reminder}
          </p>
        )}

        {isHost && (
          <div className="space-y-3">
            <label htmlFor="exchange-date" className="text-sm font-medium">
              Set the exchange date{" "}
              <span className="text-muted-foreground">(UTC calendar date)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="exchange-date"
                type="date"
                value={dateInput}
                onChange={(event) => setDateDraft(event.target.value)}
                className="w-auto min-w-44"
              />
              <Button onClick={() => void saveDate()} disabled={saving}>
                {saving ? "Saving…" : "Save date"}
              </Button>
              {details?.date && (
                <Button
                  variant="outline"
                  onClick={() => {
                    void saveDate("");
                  }}
                  disabled={saving}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        )}

        {isHost && progress.length > 0 && (
          <section
            className="space-y-3 border-t border-border pt-4"
            aria-label="Participant progress"
          >
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" />
                {progress.length} joined
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Gift className="size-4" />
                {wishlistsComplete}/{progress.length} wishlists
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="size-4" />
                {matchesViewed}/{progress.length} matches viewed
              </span>
            </div>
            <ul className="space-y-2">
              {progress.map((member) => (
                <li
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <span>{member.name}</span>
                  <span className="flex gap-3 text-muted-foreground">
                    <span
                      className="inline-flex items-center gap-1"
                      title="Wishlist status"
                    >
                      <Gift className="size-3.5" />
                      {member.wishlist ? (
                        <Check
                          className="size-3.5 text-primary"
                          aria-label="Wishlist complete"
                        />
                      ) : (
                        "Pending"
                      )}
                    </span>
                    <span
                      className="inline-flex items-center gap-1"
                      title="Match status"
                    >
                      <Eye className="size-3.5" />
                      {member.viewed ? (
                        <Check
                          className="size-3.5 text-primary"
                          aria-label="Match viewed"
                        />
                      ) : (
                        "Pending"
                      )}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </CardContent>
    </Card>
  );
}

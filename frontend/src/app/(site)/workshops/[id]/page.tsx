"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getClientUser, ClientUser } from "@/lib/auth.client";
import { mediaUrl } from "@/lib/media";
import { FormSuccessState } from "@/components/FormSuccessState";
import { PhoneInput } from "@/components/PhoneInput";

interface Workshop {
  id: number;
  title: string;
  description: string;
  price: number;
  durationMinutes: number;
  instructorName: string;
  location: string;
  ageMin?: number;
  ageMax?: number;
  skillLevel: string;
  materialsIncluded: string;
  requirements?: string;
  category: string;
  imageUrls: string[];
}

interface Session {
  id: number;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
  availableSpots: number;
  isFullyBooked: boolean;
  status: string;
}

interface BookingResponse {
  workshopSessionId: number;
  workshopId: number;
  status: string;
}

const inputCls =
  "w-full font-ui text-sm font-normal px-3 py-2.5 border border-black/[0.09] bg-white placeholder:text-ink/40 focus:outline-none focus:border-accent/50 transition";

export default function WorkshopDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [user, setUser] = useState<ClientUser | null>(null);
  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [participants, setParticipants] = useState(1);
  const [policyAgreed, setPolicyAgreed] = useState(false);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingDone, setBookingDone] = useState(false);

  // Guest fields (shown when not logged in)
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");

  const [giftInput, setGiftInput] = useState("");
  const [giftApplying, setGiftApplying] = useState(false);
  const [giftError, setGiftError] = useState("");
  const [appliedGift, setAppliedGift] = useState<{ code: string; appliedAmount: number } | null>(null);

  // Already-booked session IDs for the logged-in user
  const [bookedSessionIds, setBookedSessionIds] = useState<Set<number>>(new Set());
  const [alreadyBookedMsg, setAlreadyBookedMsg] = useState("");

  // Resolve user on mount — cookie-based, client-only
  useEffect(() => {
    setUser(getClientUser());
  }, []);

  // Fetch workshop + sessions
  useEffect(() => {
    const workshopId = Number(id);
    Promise.all([
      api.get<Workshop>(`/api/workshops/${workshopId}`),
      api.get<Session[]>(`/api/sessions/workshop/${workshopId}`),
    ])
      .then(([w, s]) => {
        setWorkshop(w as Workshop);
        setSessions(s as Session[]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  // Fetch user's existing bookings once user is resolved
  useEffect(() => {
    if (!user) return;
    const workshopId = Number(id);
    api
      .get<BookingResponse[]>("/api/bookings/my")
      .then((myBookings) => {
        const booked = myBookings
          .filter((b) => b.workshopId === workshopId && b.status !== "Cancelled")
          .map((b) => b.workshopSessionId);
        setBookedSessionIds(new Set(booked));
      })
      .catch(() => {});
  }, [user, id]);

  function handleSessionClick(s: Session) {
    if (bookedSessionIds.has(s.id)) {
      setAlreadyBookedMsg("You already have an active booking for this session.");
      setSelectedSession(null);
      return;
    }
    setAlreadyBookedMsg("");
    setSelectedSession(s.id === selectedSession?.id ? null : s);
  }

  async function applyGiftCard() {
    if (!giftInput.trim() || !workshop) return;
    setGiftApplying(true);
    setGiftError("");
    setAppliedGift(null);
    const total = workshop.price * participants;
    try {
      const res = await api.post<{
        valid: boolean;
        error?: string;
        code?: string;
        appliedAmount?: number;
      }>("/api/gift-cards/validate", { code: giftInput.trim(), orderAmount: total });
      if (!res.valid) setGiftError(res.error ?? "Invalid gift card.");
      else setAppliedGift({ code: res.code!, appliedAmount: res.appliedAmount! });
    } catch {
      setGiftError("Could not apply gift card.");
    } finally {
      setGiftApplying(false);
    }
  }

  async function handleBook() {
    if (!selectedSession) return;
    setBooking(true);
    setBookingError("");
    try {
      const payload: Record<string, unknown> = {
        workshopSessionId: selectedSession.id,
        participantCount: participants,
        policyAgreed: true,
        specialRequirements: null,
        giftCardCode: appliedGift?.code ?? null,
      };
      if (!user) {
        payload.guestName = guestName.trim();
        payload.guestEmail = guestEmail.trim();
        payload.guestPhone = guestPhone.trim() || null;
      }
      const result = await api.post<{ bookingId: number; redirectUrl: string }>(
        "/api/bookings",
        payload,
      );
      window.location.href = result.redirectUrl;
    } catch (e: unknown) {
      setBookingError(e instanceof Error ? e.message : "Booking failed.");
    } finally {
      setBooking(false);
    }
  }

  const isGuestFormValid = !user
    ? guestName.trim().length > 0 && guestEmail.trim().includes("@")
    : true;

  if (loading)
    return (
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="animate-pulse space-y-4">
          <div className="w-full aspect-[16/7] bg-sunken" />
          <div className="h-8 bg-sunken w-1/2" />
          <div className="h-4 bg-sunken w-full" />
          <div className="h-4 bg-sunken w-3/4" />
        </div>
      </div>
    );

  if (!workshop)
    return (
      <div className="text-center py-24 px-6">
        <p className="font-display text-2xl font-normal text-ink/40">Workshop not found.</p>
      </div>
    );

  if (bookingDone)
    return (
      <FormSuccessState
        title="Booking Received!"
        body="Check your email — we'll confirm your spot shortly."
      >
        {user ? (
          <button
            onClick={() => router.push("/account")}
            className="font-ui font-normal text-sm bg-accent text-white px-7 py-3.5 hover:bg-accent/90 transition"
          >
            View My Bookings
          </button>
        ) : (
          <button
            onClick={() => router.push("/workshops")}
            className="font-ui font-normal text-sm bg-accent text-white px-7 py-3.5 hover:bg-accent/90 transition"
          >
            Browse More Workshops
          </button>
        )}
      </FormSuccessState>
    );

  const cover = mediaUrl(workshop.imageUrls?.[0]);
  const netTotal = Math.max(
    0,
    workshop.price * participants - (appliedGift?.appliedAmount ?? 0),
  );

  return (
    <div className="bg-page min-h-screen">
      {cover && (
        <div className="w-full aspect-[16/7] bg-sunken overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt={workshop.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-5 gap-10">
          {/* Workshop info */}
          <div className="lg:col-span-3 space-y-6">
            <div>
              <p className="font-ui text-xs font-normal text-accent uppercase tracking-widest mb-2">
                {workshop.category} &middot;{" "}
                {workshop.skillLevel === "AllLevels" ? "All Levels" : workshop.skillLevel}
              </p>
              <h1 className="font-display text-4xl font-normal text-ink mb-3">
                {workshop.title}
              </h1>
              <p className="font-ui text-base text-ink/70 leading-relaxed">
                {workshop.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Price", value: `${workshop.price.toFixed(3)} KWD` },
                { label: "Duration", value: `${workshop.durationMinutes} min` },
                { label: "Instructor", value: workshop.instructorName },
                { label: "Location", value: workshop.location },
              ].map((m) => (
                <div key={m.label} className="bg-sunken p-4">
                  <p className="font-ui text-xs text-ink/50 uppercase tracking-wide mb-1">
                    {m.label}
                  </p>
                  <p className="font-ui text-sm font-normal text-ink">{m.value}</p>
                </div>
              ))}
            </div>

            {workshop.materialsIncluded && (
              <p className="font-ui text-sm text-ink/70">
                <span className="font-normal">Materials included:</span>{" "}
                {workshop.materialsIncluded}
              </p>
            )}
            {workshop.requirements && (
              <p className="font-ui text-sm text-ink/70">
                <span className="font-normal">Requirements:</span> {workshop.requirements}
              </p>
            )}
            {(workshop.ageMin || workshop.ageMax) && (
              <p className="font-ui text-sm text-ink/70">
                <span className="font-normal">Age:</span> {workshop.ageMin ?? "Any"}–
                {workshop.ageMax ?? "Any"}
              </p>
            )}
          </div>

          {/* Sessions + Booking sidebar */}
          <div className="lg:col-span-2">
            <div className="bg-page border border-black/[0.07] p-6 sticky top-24">
              <h2 className="font-display text-xl font-normal text-ink mb-4">
                Upcoming Sessions
              </h2>

              {sessions.length === 0 ? (
                <p className="font-ui text-sm text-ink/50">
                  No upcoming sessions scheduled.
                </p>
              ) : (
                <div className="space-y-2 mb-5">
                  {sessions.map((s) => {
                    const isBooked = bookedSessionIds.has(s.id);
                    return (
                      <button
                        key={s.id}
                        disabled={s.isFullyBooked && !isBooked}
                        onClick={() => handleSessionClick(s)}
                        className={`w-full text-left border px-4 py-3 text-sm transition ${
                          isBooked
                            ? "border-info/40 bg-info/5"
                            : selectedSession?.id === s.id
                              ? "border-accent bg-accent/5"
                              : s.isFullyBooked
                                ? "border-black/[0.06] bg-sunken opacity-50 cursor-not-allowed"
                                : "border-black/[0.07] hover:border-accent/30 hover:bg-sunken/60"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-ui font-normal text-ink text-xs">
                              {new Date(s.startTime).toLocaleDateString("en-GB", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                              })}
                            </p>
                            <p className="font-ui text-ink/60 text-xs mt-0.5">
                              {new Date(s.startTime).toLocaleTimeString("en-GB", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                              {" – "}
                              {new Date(s.endTime).toLocaleTimeString("en-GB", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                          <span
                            className={`font-ui text-xs font-normal ${
                              isBooked
                                ? "text-info"
                                : s.isFullyBooked
                                  ? "text-danger"
                                  : "text-accent"
                            }`}
                          >
                            {isBooked
                              ? "Booked ✓"
                              : s.isFullyBooked
                                ? "Full"
                                : `${s.availableSpots} left`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {alreadyBookedMsg && !selectedSession && (
                <p className="font-ui text-sm text-info bg-info/10 px-4 py-3 mb-4">
                  {alreadyBookedMsg}
                </p>
              )}

              {selectedSession && (
                <div className="border-t border-black/[0.06] pt-5 space-y-4">
                  {/* Participants + running total */}
                  <div className="flex items-center gap-3">
                    <span className="font-ui text-sm font-normal text-ink">Participants</span>
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        onClick={() => {
                          setParticipants((p) => Math.max(1, p - 1));
                          setAppliedGift(null);
                          setGiftInput("");
                        }}
                        className="w-7 h-7 border border-black/[0.09] font-ui text-sm hover:bg-sunken transition"
                      >
                        −
                      </button>
                      <span className="font-ui text-sm font-normal w-5 text-center">
                        {participants}
                      </span>
                      <button
                        onClick={() => {
                          setParticipants((p) =>
                            Math.min(selectedSession.availableSpots, p + 1),
                          );
                          setAppliedGift(null);
                          setGiftInput("");
                        }}
                        className="w-7 h-7 border border-black/[0.09] font-ui text-sm hover:bg-sunken transition"
                      >
                        +
                      </button>
                    </div>
                    <div className="text-right">
                      {appliedGift && (
                        <p className="font-ui text-xs text-olive-ui">
                          −{appliedGift.appliedAmount.toFixed(3)} KWD
                        </p>
                      )}
                      <span className="font-display text-base font-normal text-ink">
                        {netTotal.toFixed(3)} KWD
                      </span>
                    </div>
                  </div>

                  {/* Gift card */}
                  {appliedGift ? (
                    <div className="flex items-center justify-between border border-black/[0.07] px-3 py-2.5 bg-sunken">
                      <div>
                        <span className="font-mono text-xs text-olive-ui tracking-widest">
                          {appliedGift.code}
                        </span>
                        <span className="font-ui text-xs text-olive-ui ml-2">
                          −{appliedGift.appliedAmount.toFixed(3)} KWD
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setAppliedGift(null);
                          setGiftInput("");
                        }}
                        className="font-ui text-xs text-olive-ui underline"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex gap-2">
                        <input
                          value={giftInput}
                          onChange={(e) => {
                            setGiftInput(e.target.value.toUpperCase());
                            setGiftError("");
                          }}
                          onKeyDown={(e) =>
                            e.key === "Enter" && (e.preventDefault(), applyGiftCard())
                          }
                          placeholder="Gift card code"
                          className={`${inputCls} flex-1`}
                        />
                        <button
                          type="button"
                          onClick={applyGiftCard}
                          disabled={giftApplying || !giftInput.trim()}
                          className="font-ui text-xs text-white bg-[#9D9D6D] px-4 hover:opacity-90 transition disabled:opacity-40 whitespace-nowrap"
                        >
                          {giftApplying ? "…" : "Apply"}
                        </button>
                      </div>
                      {giftError && (
                        <p className="font-ui text-xs text-danger">{giftError}</p>
                      )}
                    </div>
                  )}

                  {/* Guest fields — only shown when not logged in */}
                  {!user && (
                    <div className="space-y-2.5">
                      <p className="font-ui text-xs text-ink/50">Your details</p>
                      <input
                        type="text"
                        placeholder="Full name *"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        className={inputCls}
                      />
                      <input
                        type="email"
                        placeholder="Email address *"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        className={inputCls}
                      />
                      <PhoneInput
                        value={guestPhone}
                        onChange={setGuestPhone}
                        label=""
                        placeholder="XXXX XXXX"
                        inputClassName="font-ui"
                      />
                    </div>
                  )}

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={policyAgreed}
                      onChange={(e) => setPolicyAgreed(e.target.checked)}
                      className="mt-0.5 accent-[var(--color-accent)] shrink-0"
                    />
                    <span className="font-ui text-xs text-ink/60 leading-relaxed">
                      I have read and agree to the Workshop Booking, Cancellation &amp; Refund
                      Policy. Bookings are non-refundable. Rescheduling must be requested at
                      least 48 hours in advance and is allowed once only.
                    </span>
                  </label>

                  {bookingError && (
                    <p className="font-ui text-sm text-danger">{bookingError}</p>
                  )}

                  <button
                    disabled={!policyAgreed || booking || !isGuestFormValid}
                    onClick={handleBook}
                    className="w-full font-ui font-normal text-sm bg-accent text-white py-3.5 hover:bg-accent/90 transition disabled:opacity-40"
                  >
                    {booking
                      ? "Booking…"
                      : `Book Now – ${netTotal.toFixed(3)} KWD`}
                  </button>

                  {!user && (
                    <p className="font-ui text-xs text-center text-ink/50">
                      Already have an account?{" "}
                      <button
                        onClick={() => router.push("/account/login")}
                        className="text-accent hover:underline"
                      >
                        Sign in
                      </button>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
